import "server-only";
import { and, asc, desc, eq, gte, inArray, lt, sql, ne } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import type { Event } from "../db/schema";
import { ApiError, assert } from "../errors";
import { newCertNo } from "../ids";
import { checkCompleteness, eventPhase, validateTimes } from "@/shared/event";
import { DEFAULT_AGREEMENT } from "@/shared/defaults";
import { notify, notifyMany } from "./messages";
import type { Agreement, EventGroup, ExtraField, RefundRule, ScheduleItem, Sponsor, VenueZone } from "@/shared/types";

const DAY = 86400000;
const CST = 8 * 3600000;
const cstDayStart = (offset = 0) => new Date(Math.floor((Date.now() + CST) / DAY) * DAY - CST + offset * DAY);

export async function getOwnedEvent(orgId: number, eventId: number) {
  const db = await getDb();
  const [ev] = await db.select().from(s.events).where(eq(s.events.id, eventId));
  assert(ev, 404, "赛事不存在");
  assert(ev.orgId === orgId, 403, "无权操作该赛事");
  return ev;
}

function assertEditable(ev: Event) {
  if (ev.status === "pending") throw new ApiError(400, "赛事审核中，暂不可编辑");
}

/* ───────── dashboard ───────── */

export async function organizerDashboard(orgId: number) {
  const db = await getDb();
  const today = cstDayStart(0);
  const yesterday = cstDayStart(-1);
  const evRows = await db.select().from(s.events).where(eq(s.events.orgId, orgId));
  const evIds = evRows.map((e) => e.id);
  const inOrg = evIds.length ? inArray(s.orders.eventId, evIds) : sql`false`;

  const regCount = async (from: Date, to: Date) => {
    const [r] = await db
      .select({ n: sql<number>`count(${s.orderParticipants.id})::int` })
      .from(s.orderParticipants)
      .innerJoin(s.orders, eq(s.orders.id, s.orderParticipants.orderId))
      .where(and(inOrg, inArray(s.orders.status, ["paid", "completed", "refunding"]), gte(s.orders.paidAt, from), lt(s.orders.paidAt, to)));
    return r?.n ?? 0;
  };
  const revenue = async (from?: Date, to?: Date) => {
    const conds = [inOrg, inArray(s.orders.status, ["paid", "completed", "refunding"])];
    if (from) conds.push(gte(s.orders.paidAt, from));
    if (to) conds.push(lt(s.orders.paidAt, to));
    const [r] = await db.select({ n: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int` }).from(s.orders).where(and(...conds));
    return r?.n ?? 0;
  };
  const tomorrow = cstDayStart(1);
  const [regToday, regYesterday, salesTotal, salesToday, salesYesterday] = await Promise.all([
    regCount(today, tomorrow),
    regCount(yesterday, today),
    revenue(),
    revenue(today, tomorrow),
    revenue(yesterday, today),
  ]);
  const pendingAudit = await db.$count(s.orders, and(inOrg, eq(s.orders.auditStatus, "pending"), eq(s.orders.status, "paid")));
  const refunding = await db.$count(s.orders, and(inOrg, eq(s.orders.status, "refunding")));
  const toVerify = await db.$count(s.tickets, and(eq(s.tickets.orgId, orgId), eq(s.tickets.status, "unused"), eq(s.tickets.kind, "event")));
  const verifiedToday = await db.$count(s.verifications, and(eq(s.verifications.orgId, orgId), eq(s.verifications.success, true), gte(s.verifications.createdAt, today)));
  const results = evIds.length ? await db.$count(s.certificates, inArray(s.certificates.eventId, evIds)) : 0;
  const unsettled = await (async () => {
    const running = evRows.filter((e) => !e.endAt || e.endAt.getTime() > Date.now() - 7 * DAY).map((e) => e.id);
    if (!running.length) return 0;
    const [r] = await db
      .select({ n: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int` })
      .from(s.orders)
      .where(and(inArray(s.orders.eventId, running), inArray(s.orders.status, ["paid", "completed"])));
    return r?.n ?? 0;
  })();

  // Current event: nearest published event that hasn't ended
  const tmapRows = evIds.length ? await db.select().from(s.ticketTypes).where(inArray(s.ticketTypes.eventId, evIds)) : [];
  const current = evRows
    .filter((e) => e.status === "published" && e.endAt && e.endAt.getTime() > Date.now())
    .sort((a, b) => (a.startAt?.getTime() ?? 0) - (b.startAt?.getTime() ?? 0))[0];
  let progress = null;
  if (current) {
    const phase = eventPhase(current, tmapRows.filter((t) => t.eventId === current.id));
    const step = phase === "upcoming" ? 1 : phase === "registering" || phase === "selling" || phase === "soldout" ? 2 : phase === "waiting" ? 3 : phase === "ongoing" ? 4 : 5;
    progress = { event: current, phase, step, percent: Math.round((step / 5) * 100) };
  }
  const endedNoResult = evRows.filter((e) => e.status === "published" && e.endAt && e.endAt.getTime() < Date.now()).length;
  const drafts = evRows.filter((e) => e.status === "draft" || e.status === "rejected").length;

  return {
    stats: { regToday, regYesterday, salesTotal, salesToday, salesYesterday, pendingAudit, refunding, toVerify, verifiedToday, results, unsettled },
    progress,
    todos: [
      pendingAudit && { key: "audit", text: `${pendingAudit} 条报名信息待审核`, level: "高", href: "/organizer/registrations?audit=pending" },
      refunding && { key: "refund", text: `${refunding} 笔退款申请待处理`, level: "高", href: "/organizer/registrations?status=refunding" },
      toVerify && { key: "verify", text: `${toVerify} 张票务待核销`, level: "中", href: "/organizer/verify" },
      endedNoResult && { key: "result", text: `${endedNoResult} 场已结束赛事可录入成绩`, level: "中", href: "/organizer/results" },
      drafts && { key: "draft", text: `${drafts} 个赛事草稿待完善`, level: "低", href: "/organizer/events?tab=draft" },
    ].filter(Boolean) as { key: string; text: string; level: string; href: string }[],
  };
}

/* ───────── events ───────── */

export async function listOrgEvents(orgId: number, tab?: string) {
  const db = await getDb();
  const rows = await db.select().from(s.events).where(eq(s.events.orgId, orgId)).orderBy(desc(s.events.updatedAt));
  const ids = rows.map((r) => r.id);
  const types = ids.length ? await db.select().from(s.ticketTypes).where(inArray(s.ticketTypes.eventId, ids)) : [];
  const stats = ids.length
    ? await db
        .select({
          eventId: s.orders.eventId,
          revenue: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int`,
          tickets: sql<number>`coalesce(sum(${s.orders.quantity}),0)::int`,
        })
        .from(s.orders)
        .where(and(inArray(s.orders.eventId, ids), inArray(s.orders.status, ["paid", "completed", "refunding"])))
        .groupBy(s.orders.eventId)
    : [];
  const regs = ids.length
    ? await db
        .select({ eventId: s.orders.eventId, n: sql<number>`count(${s.orderParticipants.id})::int` })
        .from(s.orderParticipants)
        .innerJoin(s.orders, eq(s.orders.id, s.orderParticipants.orderId))
        .where(and(inArray(s.orders.eventId, ids), inArray(s.orders.status, ["paid", "completed", "refunding"]), eq(s.orders.identity, "athlete")))
        .groupBy(s.orders.eventId)
    : [];
  const list = rows.map((ev) => {
    const tt = types.filter((t) => t.eventId === ev.id);
    const st = stats.find((x) => x.eventId === ev.id);
    return {
      event: ev,
      phase: eventPhase(ev, tt.filter((t) => t.enabled)),
      typeCount: tt.length,
      registrations: regs.find((x) => x.eventId === ev.id)?.n ?? 0,
      ticketsSold: st?.tickets ?? 0,
      revenue: st?.revenue ?? 0,
    };
  });
  if (!tab || tab === "all") return list;
  return list.filter(({ event, phase }) => {
    if (tab === "draft") return ["draft", "rejected", "pending"].includes(event.status);
    if (tab === "registering") return phase === "registering" || phase === "upcoming";
    if (tab === "selling") return phase === "selling" || phase === "soldout" || phase === "waiting" || phase === "ongoing";
    if (tab === "ended") return phase === "ended" || event.status === "offline";
    return true;
  });
}

export interface BasicInput {
  title: string;
  cover?: string | null;
  sport: string;
  mode: string;
  realnameMode: string;
  province?: string;
  city?: string;
  district?: string;
  venue?: string;
  address?: string;
  lat?: string;
  lng?: string;
  startAt: Date | null;
  endAt: Date | null;
  regStartAt: Date | null;
  regEndAt: Date | null;
}

function validateBasic(b: BasicInput) {
  const title = b.title.trim();
  assert(title.length >= 2 && title.length <= 50, 400, "赛事名称 2-50 个字");
  const err = validateTimes(b);
  assert(!err, 400, err ?? "");
}

export async function createEvent(orgId: number, b: BasicInput) {
  validateBasic(b);
  const db = await getDb();
  const [ev] = await db
    .insert(s.events)
    .values({
      orgId,
      title: b.title.trim(),
      cover: b.cover || null,
      sport: b.sport,
      mode: b.mode,
      realnameMode: b.realnameMode,
      province: b.province || null,
      city: b.city || null,
      district: b.district || null,
      venue: b.venue || null,
      address: b.address || null,
      lat: b.lat || null,
      lng: b.lng || null,
      startAt: b.startAt,
      endAt: b.endAt,
      regStartAt: b.regStartAt,
      regEndAt: b.regEndAt,
      status: "draft",
      agreement: { ...DEFAULT_AGREEMENT, title: `${b.title.trim()} 参赛协议` },
    })
    .returning();
  return ev;
}

export async function updateEventBasic(orgId: number, id: number, b: BasicInput) {
  const ev = await getOwnedEvent(orgId, id);
  assertEditable(ev);
  validateBasic(b);
  const db = await getDb();
  const [u] = await db
    .update(s.events)
    .set({
      title: b.title.trim(),
      cover: b.cover ?? ev.cover,
      sport: b.sport,
      mode: b.mode,
      realnameMode: b.realnameMode,
      province: b.province || null,
      city: b.city || null,
      district: b.district || null,
      venue: b.venue || null,
      address: b.address || null,
      lat: b.lat || null,
      lng: b.lng || null,
      startAt: b.startAt,
      endAt: b.endAt,
      regStartAt: b.regStartAt,
      regEndAt: b.regEndAt,
      updatedAt: new Date(),
    })
    .where(eq(s.events.id, id))
    .returning();
  return u;
}

export interface DetailInput {
  subtitle?: string;
  notices: string[];
  intro: string;
  gallery: string[];
  disclaimer: string;
  forceReadSeconds: number;
  sponsors: Sponsor[];
  groups?: EventGroup[];
  schedule?: ScheduleItem[];
  zones?: VenueZone[];
  agreement?: Agreement | null;
}

export async function updateEventDetail(orgId: number, id: number, d: DetailInput) {
  const ev = await getOwnedEvent(orgId, id);
  assertEditable(ev);
  assert(d.intro.length <= 1000, 400, "简介最多 1000 字");
  assert(d.gallery.length <= 12, 400, "图集最多 12 张");
  const db = await getDb();
  const [u] = await db
    .update(s.events)
    .set({
      subtitle: d.subtitle ?? ev.subtitle,
      notices: d.notices.map((n) => n.trim()).filter(Boolean),
      intro: d.intro.trim() || null,
      gallery: d.gallery,
      disclaimer: d.disclaimer.trim() || null,
      forceReadSeconds: d.forceReadSeconds,
      sponsors: d.sponsors,
      groups: d.groups ?? ev.groups,
      schedule: d.schedule ?? ev.schedule,
      zones: d.zones ?? ev.zones,
      agreement: d.agreement === undefined ? ev.agreement : d.agreement,
      updatedAt: new Date(),
    })
    .where(eq(s.events.id, id))
    .returning();
  return u;
}

export async function updateEventTags(orgId: number, id: number, tags: string[]) {
  const ev = await getOwnedEvent(orgId, id);
  assertEditable(ev);
  assert(tags.length <= 8, 400, "最多选择 8 个标签");
  const db = await getDb();
  await db.update(s.events).set({ tags, updatedAt: new Date() }).where(eq(s.events.id, id));
}

export async function eventEditorData(orgId: number, id: number) {
  const ev = await getOwnedEvent(orgId, id);
  const db = await getDb();
  const types = await db.select().from(s.ticketTypes).where(eq(s.ticketTypes.eventId, id)).orderBy(asc(s.ticketTypes.sort));
  const prods = await db
    .select({ link: s.eventProducts, product: s.products })
    .from(s.eventProducts)
    .leftJoin(s.products, eq(s.products.id, s.eventProducts.productId))
    .where(eq(s.eventProducts.eventId, id))
    .orderBy(asc(s.eventProducts.sort));
  const completeness = checkCompleteness(ev, types.length);
  return { event: ev, types, products: prods, completeness, ready: completeness.every((c) => c.done) };
}

export async function submitForReview(orgId: number, id: number) {
  const { event, ready, completeness } = await eventEditorData(orgId, id);
  assert(["draft", "rejected", "offline"].includes(event.status), 400, "当前状态不可提交审核");
  assert(ready, 400, `请先完善：${completeness.filter((c) => !c.done).map((c) => c.label).join("、")}`);
  const db = await getDb();
  await db.update(s.events).set({ status: "pending", submittedAt: new Date(), rejectReason: null }).where(eq(s.events.id, id));
}

export async function withdrawReview(orgId: number, id: number) {
  const ev = await getOwnedEvent(orgId, id);
  assert(ev.status === "pending", 400, "该赛事不在审核中");
  const db = await getDb();
  await db.update(s.events).set({ status: "draft" }).where(eq(s.events.id, id));
}

export async function takeOffline(orgId: number, id: number) {
  const ev = await getOwnedEvent(orgId, id);
  assert(ev.status === "published", 400, "仅已上架赛事可下架");
  const db = await getDb();
  await db.update(s.events).set({ status: "offline", updatedAt: new Date() }).where(eq(s.events.id, id));
}

export async function copyEvent(orgId: number, id: number) {
  const ev = await getOwnedEvent(orgId, id);
  const db = await getDb();
  const { id: _id, createdAt: _c, updatedAt: _u, publishedAt: _p, submittedAt: _s, views: _v, ...rest } = ev;
  void [_id, _c, _u, _p, _s, _v];
  const [copy] = await db
    .insert(s.events)
    .values({ ...rest, title: `${ev.title}（副本）`.slice(0, 50), status: "draft", featured: false, rejectReason: null })
    .returning();
  const types = await db.select().from(s.ticketTypes).where(eq(s.ticketTypes.eventId, id));
  for (const t of types) {
    const { id: _tid, createdAt: _tc, ...trest } = t;
    void [_tid, _tc];
    await db.insert(s.ticketTypes).values({ ...trest, eventId: copy.id, sold: 0, stock: t.quota === 0 ? 99999 : t.quota });
  }
  return copy;
}

export async function deleteDraft(orgId: number, id: number) {
  const ev = await getOwnedEvent(orgId, id);
  assert(ev.status === "draft" || ev.status === "rejected", 400, "仅草稿可删除");
  const db = await getDb();
  await db.delete(s.ticketTypes).where(eq(s.ticketTypes.eventId, id));
  await db.delete(s.eventProducts).where(eq(s.eventProducts.eventId, id));
  await db.delete(s.events).where(eq(s.events.id, id));
}

/* ───────── ticket types ───────── */

export interface TicketTypeInput {
  name: string;
  kind: string;
  mode: string;
  desc?: string;
  price: number; // cents
  quota: number;
  teamMin: number;
  teamMax: number;
  needQualification: boolean;
  qualificationReq?: string;
  agreementEnabled: boolean;
  minAge: number | null;
  maxAge: number | null;
  gender: string;
  extraFields: ExtraField[];
  refundRule: RefundRule;
  settleTrigger: string;
  settleDays: number;
  sort: number;
  enabled?: boolean;
}

function validateTicketType(t: TicketTypeInput) {
  assert(t.name.trim().length >= 1 && t.name.length <= 30, 400, "票种名称 1-30 个字");
  assert(t.price >= 0 && t.price <= 10_000_000, 400, "报名费不正确");
  assert(t.quota >= 0, 400, "名额不正确");
  if (t.mode === "team") assert(t.teamMin >= 2 && t.teamMax >= t.teamMin && t.teamMax <= 20, 400, "团队人数范围不正确");
  if (t.minAge != null && t.maxAge != null) assert(t.maxAge >= t.minAge, 400, "最大年龄需不小于最小年龄");
  if (t.needQualification) assert(t.qualificationReq?.trim(), 400, "请填写资审要求");
  assert(t.refundRule.ratio >= 0 && t.refundRule.ratio <= 100, 400, "退款比例 0-100");
}

export async function saveTicketType(orgId: number, eventId: number, t: TicketTypeInput, id?: number) {
  const ev = await getOwnedEvent(orgId, eventId);
  assertEditable(ev);
  validateTicketType(t);
  const db = await getDb();
  const values = {
    name: t.name.trim(),
    kind: t.kind,
    mode: t.mode,
    desc: t.desc?.trim() || null,
    price: t.price,
    quota: t.quota,
    teamMin: t.mode === "team" ? t.teamMin : 1,
    teamMax: t.mode === "team" ? t.teamMax : 1,
    needQualification: t.needQualification,
    qualificationReq: t.needQualification ? t.qualificationReq?.trim() : null,
    agreementEnabled: t.agreementEnabled,
    minAge: t.minAge,
    maxAge: t.maxAge,
    gender: t.gender,
    extraFields: t.extraFields,
    refundRule: t.refundRule,
    settleTrigger: t.settleTrigger,
    settleDays: t.settleDays,
    sort: t.sort,
    enabled: t.enabled ?? true,
    saleStartAt: ev.regStartAt,
    saleEndAt: t.kind === "audience" || t.kind === "vip" ? ev.endAt : ev.regEndAt,
  };
  if (id) {
    const [old] = await db.select().from(s.ticketTypes).where(and(eq(s.ticketTypes.id, id), eq(s.ticketTypes.eventId, eventId)));
    assert(old, 404, "票种不存在");
    if (t.quota > 0) assert(t.quota >= old.sold, 400, `名额不能少于已售 ${old.sold}`);
    const stock = t.quota === 0 ? 99999 : t.quota - old.sold;
    const [u] = await db.update(s.ticketTypes).set({ ...values, stock }).where(eq(s.ticketTypes.id, id)).returning();
    return u;
  }
  const [c] = await db
    .insert(s.ticketTypes)
    .values({ ...values, eventId, stock: t.quota === 0 ? 99999 : t.quota })
    .returning();
  return c;
}

export async function deleteTicketType(orgId: number, eventId: number, id: number) {
  const ev = await getOwnedEvent(orgId, eventId);
  assertEditable(ev);
  const db = await getDb();
  const [t] = await db.select().from(s.ticketTypes).where(and(eq(s.ticketTypes.id, id), eq(s.ticketTypes.eventId, eventId)));
  assert(t, 404, "票种不存在");
  if (t.sold > 0) {
    await db.update(s.ticketTypes).set({ enabled: false }).where(eq(s.ticketTypes.id, id));
    return { disabled: true };
  }
  await db.delete(s.ticketTypes).where(eq(s.ticketTypes.id, id));
  return { deleted: true };
}

/* ───────── event products (带货) ───────── */

export interface EventProductInput {
  spuId: string;
  skuId: string;
  commissionRate: number;
  sort: number;
  ruleSnapshot: string;
  enabled: boolean;
}

export async function saveEventProduct(orgId: number, eventId: number, input: EventProductInput, id?: number) {
  const ev = await getOwnedEvent(orgId, eventId);
  assertEditable(ev);
  assert(input.spuId.trim(), 400, "请输入 SPU ID");
  assert(input.commissionRate >= 0 && input.commissionRate <= 50, 400, "佣金比例 0-50%");
  assert(input.ruleSnapshot.trim(), 400, "请填写佣金规则快照");
  const db = await getDb();
  // SPU ID maps to a mall product id when numeric (demo convention); otherwise stored as external reference
  const pid = Number(input.spuId);
  let productId: number | null = null;
  if (Number.isInteger(pid)) {
    const [p] = await db.select({ id: s.products.id }).from(s.products).where(eq(s.products.id, pid));
    productId = p?.id ?? null;
  }
  if (!productId) {
    const [p] = await db
      .select({ id: s.eventProducts.productId })
      .from(s.eventProducts)
      .where(eq(s.eventProducts.spuId, input.spuId.trim()));
    productId = p?.id ?? null;
  }
  const values = {
    spuId: input.spuId.trim(),
    skuId: input.skuId.trim() || "0",
    commissionRate: input.commissionRate,
    sort: input.sort,
    ruleSnapshot: input.ruleSnapshot.trim(),
    enabled: input.enabled,
    productId,
  };
  if (id) {
    const [u] = await db.update(s.eventProducts).set(values).where(and(eq(s.eventProducts.id, id), eq(s.eventProducts.eventId, eventId))).returning();
    assert(u, 404, "带货商品不存在");
    return u;
  }
  const [c] = await db.insert(s.eventProducts).values({ ...values, eventId }).returning();
  return c;
}

export async function deleteEventProduct(orgId: number, eventId: number, id: number) {
  const ev = await getOwnedEvent(orgId, eventId);
  assertEditable(ev);
  const db = await getDb();
  await db.delete(s.eventProducts).where(and(eq(s.eventProducts.id, id), eq(s.eventProducts.eventId, eventId)));
}

/* ───────── registrations (报名管理) ───────── */

export async function listRegistrations(
  orgId: number,
  f: { tab?: "all" | "athlete" | "audience"; audit?: string; status?: string; eventId?: number; ticketTypeId?: number; q?: string } = {},
) {
  const db = await getDb();
  const evRows = await db.select({ id: s.events.id, title: s.events.title }).from(s.events).where(eq(s.events.orgId, orgId));
  if (!evRows.length) return { rows: [], counts: { all: 0, athlete: 0, audience: 0 }, events: [] };
  const conds = [inArray(s.orders.eventId, evRows.map((e) => e.id)), ne(s.orders.status, "pending"), ne(s.orders.status, "cancelled")];
  if (f.eventId) conds.push(eq(s.orders.eventId, f.eventId));
  if (f.ticketTypeId) conds.push(eq(s.orders.ticketTypeId, f.ticketTypeId));
  if (f.audit) conds.push(eq(s.orders.auditStatus, f.audit));
  if (f.status) conds.push(eq(s.orders.status, f.status));
  const orders = await db
    .select({ order: s.orders, buyer: { nickname: s.users.nickname, phone: s.users.phone } })
    .from(s.orders)
    .innerJoin(s.users, eq(s.users.id, s.orders.userId))
    .where(and(...conds))
    .orderBy(desc(s.orders.paidAt))
    .limit(200);
  const ids = orders.map((o) => o.order.id);
  const [holders, tix, tts] = await Promise.all([
    ids.length ? db.select().from(s.orderParticipants).where(inArray(s.orderParticipants.orderId, ids)) : [],
    ids.length ? db.select().from(s.tickets).where(inArray(s.tickets.orderId, ids)) : [],
    db.select().from(s.ticketTypes).where(inArray(s.ticketTypes.eventId, evRows.map((e) => e.id))),
  ]);
  let rows = orders.map(({ order, buyer }) => {
    const tt = tts.find((t) => t.id === order.ticketTypeId);
    return {
      order,
      buyer,
      ticketType: tt ?? null,
      isAthlete: tt?.kind === "athlete",
      holders: holders.filter((h) => h.orderId === order.id),
      tickets: tix.filter((t) => t.orderId === order.id),
      event: evRows.find((e) => e.id === order.eventId)!,
    };
  });
  if (f.q) rows = rows.filter((r) => r.holders.some((h) => h.name.includes(f.q!)) || r.order.orderNo.includes(f.q!) || (r.order.teamName ?? "").includes(f.q!));
  const counts = { all: rows.length, athlete: rows.filter((r) => r.isAthlete).length, audience: rows.filter((r) => !r.isAthlete).length };
  if (f.tab === "athlete") rows = rows.filter((r) => r.isAthlete);
  if (f.tab === "audience") rows = rows.filter((r) => !r.isAthlete);
  return { rows, counts, events: evRows, ticketTypes: tts };
}

/* ───────── results / certificates ───────── */

export async function eventsForResults(orgId: number) {
  const db = await getDb();
  return db.select().from(s.events).where(and(eq(s.events.orgId, orgId), eq(s.events.status, "published"))).orderBy(desc(s.events.startAt));
}

export async function resultCandidates(orgId: number, eventId: number) {
  await getOwnedEvent(orgId, eventId);
  const db = await getDb();
  const rows = await db
    .select({ holder: s.orderParticipants, order: s.orders, tt: s.ticketTypes })
    .from(s.orderParticipants)
    .innerJoin(s.orders, eq(s.orders.id, s.orderParticipants.orderId))
    .innerJoin(s.ticketTypes, eq(s.ticketTypes.id, s.orders.ticketTypeId))
    .where(and(eq(s.orders.eventId, eventId), inArray(s.orders.status, ["paid", "completed"]), inArray(s.ticketTypes.kind, ["athlete", "family"])));
  const certs = await db.select().from(s.certificates).where(eq(s.certificates.eventId, eventId)).orderBy(desc(s.certificates.createdAt));
  return { candidates: rows, certificates: certs };
}

export async function issueCertificate(
  orgId: number,
  operatorId: number,
  input: { eventId: number; holderId: number; award: string; score?: string; groupName?: string },
) {
  const ev = await getOwnedEvent(orgId, input.eventId);
  const db = await getDb();
  const [row] = await db
    .select({ holder: s.orderParticipants, order: s.orders, tt: s.ticketTypes })
    .from(s.orderParticipants)
    .innerJoin(s.orders, eq(s.orders.id, s.orderParticipants.orderId))
    .innerJoin(s.ticketTypes, eq(s.ticketTypes.id, s.orders.ticketTypeId))
    .where(eq(s.orderParticipants.id, input.holderId));
  assert(row && row.order.eventId === ev.id, 404, "参赛人不存在");
  const exists = await db.$count(
    s.certificates,
    and(eq(s.certificates.eventId, ev.id), eq(s.certificates.userId, row.order.userId), eq(s.certificates.participantName, row.holder.name)),
  );
  assert(exists === 0, 400, `${row.holder.name} 已发布过成绩证书`);
  const [cert] = await db
    .insert(s.certificates)
    .values({
      certNo: newCertNo(),
      userId: row.order.userId,
      eventId: ev.id,
      participantName: row.holder.name,
      groupName: input.groupName || row.tt.name,
      award: input.award,
      score: input.score || null,
      matchDate: ev.startAt,
      issuedBy: operatorId,
    })
    .returning();
  await notify(row.order.userId, "event", "成绩证书已发布", `${row.holder.name} 在「${ev.title}」中的成绩证书已发布，快去查看吧`, `/certificates/${cert.id}`);
  return cert;
}

/* ───────── notifications ───────── */

export async function notifyRegistrants(orgId: number, eventId: number, title: string, content: string) {
  const ev = await getOwnedEvent(orgId, eventId);
  assert(title.trim() && content.trim(), 400, "请填写通知标题和内容");
  const db = await getDb();
  const users = await db
    .selectDistinct({ id: s.orders.userId })
    .from(s.orders)
    .where(and(eq(s.orders.eventId, ev.id), inArray(s.orders.status, ["paid", "completed"])));
  const n = await notifyMany(users.map((u) => u.id), "event", `【${ev.title}】${title.trim()}`, content.trim(), `/events/${ev.id}`);
  return { sent: n };
}

/* ───────── data center ───────── */

export async function eventDataCenter(orgId: number, eventId?: number) {
  const db = await getDb();
  const evs = await db.select().from(s.events).where(eq(s.events.orgId, orgId));
  const ids = eventId ? [eventId] : evs.map((e) => e.id);
  if (eventId) await getOwnedEvent(orgId, eventId);
  if (!ids.length) return { types: [], trend: [], verify: { used: 0, total: 0 }, events: evs };
  const types = await db
    .select({ tt: s.ticketTypes, title: s.events.title })
    .from(s.ticketTypes)
    .innerJoin(s.events, eq(s.events.id, s.ticketTypes.eventId))
    .where(inArray(s.ticketTypes.eventId, ids));
  const revenueByType = await db
    .select({ id: s.orders.ticketTypeId, revenue: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int` })
    .from(s.orders)
    .where(and(inArray(s.orders.eventId, ids), inArray(s.orders.status, ["paid", "completed", "refunding"])))
    .groupBy(s.orders.ticketTypeId);
  const trend = await db
    .select({
      day: sql<string>`to_char(${s.orders.paidAt} at time zone 'Asia/Shanghai', 'MM-DD')`,
      revenue: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int`,
      orders: sql<number>`count(*)::int`,
    })
    .from(s.orders)
    .where(and(inArray(s.orders.eventId, ids), inArray(s.orders.status, ["paid", "completed", "refunding"]), gte(s.orders.paidAt, cstDayStart(-13))))
    .groupBy(sql`1`)
    .orderBy(sql`1`);
  const total = await db.$count(s.tickets, and(inArray(s.tickets.eventId, ids), ne(s.tickets.status, "refunded")));
  const used = await db.$count(s.tickets, and(inArray(s.tickets.eventId, ids), eq(s.tickets.status, "used")));
  return {
    types: types.map((t) => ({ ...t, revenue: revenueByType.find((r) => r.id === t.tt.id)?.revenue ?? 0 })),
    trend,
    verify: { used, total },
    events: evs,
  };
}
