import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, isNull, isNotNull, or, sql } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { assert } from "../errors";
import { eventPhase } from "@/shared/event";
import { notify, notifyMany } from "./messages";

const DAY = 86400000;
const CST = 8 * 3600000;
const dayStart = (offset = 0) => new Date(Math.floor((Date.now() + CST) / DAY) * DAY - CST + offset * DAY);
const PAID = ["paid", "shipped", "completed", "refunding"];

async function log(operatorId: number, action: string, target: string, detail?: string) {
  const db = await getDb();
  await db.insert(s.auditLogs).values({ operatorId, action, target, detail });
}

export async function adminDashboard() {
  const db = await getDb();
  const [users, newUsers, orgs, pendingOrgs, pendingEvents, publishedEvents, posts] = await Promise.all([
    db.$count(s.users),
    db.$count(s.users, gte(s.users.createdAt, dayStart(-6))),
    db.$count(s.organizations, eq(s.organizations.status, "approved")),
    db.$count(s.organizations, eq(s.organizations.status, "pending")),
    db.$count(s.events, eq(s.events.status, "pending")),
    db.$count(s.events, eq(s.events.status, "published")),
    db.$count(s.posts, eq(s.posts.status, "normal")),
  ]);
  const [gmv] = await db
    .select({
      total: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int`,
      event: sql<number>`coalesce(sum(case when ${s.orders.kind}='event' then ${s.orders.payAmount} else 0 end),0)::int`,
      mall: sql<number>`coalesce(sum(case when ${s.orders.kind}='mall' then ${s.orders.payAmount} else 0 end),0)::int`,
      orders: sql<number>`count(*)::int`,
    })
    .from(s.orders)
    .where(inArray(s.orders.status, PAID));
  const [today] = await db
    .select({ revenue: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int`, orders: sql<number>`count(*)::int` })
    .from(s.orders)
    .where(and(inArray(s.orders.status, PAID), gte(s.orders.paidAt, dayStart(0))));
  const trendRows = await db
    .select({
      day: sql<string>`to_char(${s.orders.paidAt} at time zone 'Asia/Shanghai', 'MM-DD')`,
      event: sql<number>`coalesce(sum(case when ${s.orders.kind}='event' then ${s.orders.payAmount} else 0 end),0)::int`,
      mall: sql<number>`coalesce(sum(case when ${s.orders.kind}='mall' then ${s.orders.payAmount} else 0 end),0)::int`,
    })
    .from(s.orders)
    .where(and(inArray(s.orders.status, PAID), gte(s.orders.paidAt, dayStart(-13))))
    .groupBy(sql`1`)
    .orderBy(sql`1`);
  const trend = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(dayStart(i - 13).getTime() + CST);
    const label = `${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    const r = trendRows.find((x) => x.day === label);
    return { day: label, event: r?.event ?? 0, mall: r?.mall ?? 0 };
  });
  const verifyToday = await db.$count(s.verifications, and(gte(s.verifications.createdAt, dayStart(0)), eq(s.verifications.success, true)));
  const refunding = await db.$count(s.orders, eq(s.orders.status, "refunding"));
  const topEvents = await db
    .select({ id: s.events.id, title: s.events.title, revenue: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int`, orders: sql<number>`count(${s.orders.id})::int` })
    .from(s.events)
    .innerJoin(s.orders, and(eq(s.orders.eventId, s.events.id), inArray(s.orders.status, PAID)))
    .groupBy(s.events.id, s.events.title)
    .orderBy(desc(sql`3`))
    .limit(5);
  return { users, newUsers, orgs, pendingOrgs, pendingEvents, publishedEvents, posts, gmv, today, trend, verifyToday, refunding, topEvents };
}

/* ── events ── */

export async function adminEvents(f: { status?: string; q?: string }) {
  const db = await getDb();
  const conds = [];
  if (f.status) conds.push(eq(s.events.status, f.status));
  if (f.q) conds.push(or(ilike(s.events.title, `%${f.q}%`), ilike(s.events.city, `%${f.q}%`)));
  const rows = await db
    .select({ event: s.events, org: { id: s.organizations.id, name: s.organizations.name } })
    .from(s.events)
    .innerJoin(s.organizations, eq(s.organizations.id, s.events.orgId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(sql`case when ${s.events.status} = 'pending' then 0 else 1 end`, desc(s.events.updatedAt));
  const ids = rows.map((r) => r.event.id);
  const types = ids.length ? await db.select().from(s.ticketTypes).where(inArray(s.ticketTypes.eventId, ids)) : [];
  const counts = await db.select({ status: s.events.status, n: sql<number>`count(*)::int` }).from(s.events).groupBy(s.events.status);
  return {
    rows: rows.map((r) => {
      const tt = types.filter((t) => t.eventId === r.event.id);
      return { ...r, types: tt, phase: eventPhase(r.event, tt.filter((t) => t.enabled)), sold: tt.reduce((a, t) => a + t.sold, 0) };
    }),
    counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) as Record<string, number>,
  };
}

export async function reviewEvent(adminId: number, eventId: number, approve: boolean, reason?: string) {
  const db = await getDb();
  const [ev] = await db.select().from(s.events).where(eq(s.events.id, eventId));
  assert(ev, 404, "赛事不存在");
  assert(ev.status === "pending", 400, "该赛事不在待审核状态");
  const [org] = await db.select().from(s.organizations).where(eq(s.organizations.id, ev.orgId));
  if (approve) {
    await db.update(s.events).set({ status: "published", publishedAt: new Date(), rejectReason: null }).where(eq(s.events.id, eventId));
    await notify(org.ownerId, "system", "赛事审核通过", `「${ev.title}」已通过审核并上架`, `/organizer/events/${ev.id}`);
  } else {
    assert(reason?.trim(), 400, "请填写驳回原因");
    await db.update(s.events).set({ status: "rejected", rejectReason: reason }).where(eq(s.events.id, eventId));
    await notify(org.ownerId, "system", "赛事审核未通过", `「${ev.title}」未通过审核：${reason}`, `/organizer/events/${ev.id}`);
  }
  await log(adminId, approve ? "approve_event" : "reject_event", `event:${eventId}`, reason);
}

export async function setEventFlags(adminId: number, eventId: number, patch: { featured?: boolean; status?: "offline" | "published" }) {
  const db = await getDb();
  const [ev] = await db.select().from(s.events).where(eq(s.events.id, eventId));
  assert(ev, 404, "赛事不存在");
  const set: Partial<typeof s.events.$inferInsert> = {};
  if (patch.featured !== undefined) set.featured = patch.featured;
  if (patch.status) {
    assert(ev.status === "published" || ev.status === "offline", 400, "仅可上/下架已审核赛事");
    set.status = patch.status;
  }
  await db.update(s.events).set(set).where(eq(s.events.id, eventId));
  await log(adminId, "update_event", `event:${eventId}`, JSON.stringify(patch));
}

/* ── organizations ── */

export async function adminOrgs(f: { type?: string; status?: string }) {
  const db = await getDb();
  const conds = [];
  if (f.type) conds.push(eq(s.organizations.type, f.type));
  if (f.status) conds.push(eq(s.organizations.status, f.status));
  return db
    .select({ org: s.organizations, owner: { id: s.users.id, nickname: s.users.nickname, phone: s.users.phone } })
    .from(s.organizations)
    .innerJoin(s.users, eq(s.users.id, s.organizations.ownerId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(sql`case when ${s.organizations.status} = 'pending' then 0 else 1 end`, desc(s.organizations.createdAt));
}

export async function reviewOrg(adminId: number, orgId: number, action: "approve" | "reject" | "disable" | "enable", reason?: string) {
  const db = await getDb();
  const [org] = await db.select().from(s.organizations).where(eq(s.organizations.id, orgId));
  assert(org, 404, "主体不存在");
  const label = org.type === "merchant" ? "商家入驻" : "赛事方入驻";
  if (action === "approve") {
    assert(org.status === "pending", 400, "该申请不在审核中");
    const code = `SLZ${new Date().getFullYear()}${String(orgId).padStart(4, "0")}`;
    await db.update(s.organizations).set({ status: "approved", reviewedAt: new Date(), partnerCode: org.partnerCode ?? code, rejectReason: null }).where(eq(s.organizations.id, orgId));
    await notify(org.ownerId, "system", `${label}审核通过`, `恭喜！「${org.name}」已入驻石榴籽，快去工作台开始经营吧`, org.type === "merchant" ? "/merchant" : "/organizer");
  } else if (action === "reject") {
    assert(org.status === "pending", 400, "该申请不在审核中");
    assert(reason?.trim(), 400, "请填写驳回原因");
    await db.update(s.organizations).set({ status: "rejected", reviewedAt: new Date(), rejectReason: reason }).where(eq(s.organizations.id, orgId));
    await notify(org.ownerId, "system", `${label}审核未通过`, `「${org.name}」入驻申请未通过：${reason}`, `/join?type=${org.type}`);
  } else if (action === "disable") {
    assert(org.status === "approved", 400, "仅已入驻主体可停用");
    await db.update(s.organizations).set({ status: "disabled" }).where(eq(s.organizations.id, orgId));
  } else {
    assert(org.status === "disabled", 400, "该主体未停用");
    await db.update(s.organizations).set({ status: "approved" }).where(eq(s.organizations.id, orgId));
  }
  await log(adminId, `${action}_org`, `org:${orgId}`, reason);
}

/* ── users ── */

export async function adminUsers(f: { q?: string; role?: string }) {
  const db = await getDb();
  const conds = [];
  if (f.q) conds.push(or(ilike(s.users.nickname, `%${f.q}%`), ilike(s.users.phone, `%${f.q}%`), ilike(s.users.realName, `%${f.q}%`)));
  if (f.role === "admin") conds.push(eq(s.users.role, "admin"));
  if (f.role === "banned") conds.push(isNotNull(s.users.bannedAt));
  if (f.role === "verified") conds.push(isNotNull(s.users.realName));
  const rows = await db.select().from(s.users).where(conds.length ? and(...conds) : undefined).orderBy(desc(s.users.createdAt)).limit(200);
  const orderCounts = await db
    .select({ userId: s.orders.userId, n: sql<number>`count(*)::int`, amount: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int` })
    .from(s.orders)
    .where(inArray(s.orders.status, PAID))
    .groupBy(s.orders.userId);
  return rows.map((u) => ({ user: u, orders: orderCounts.find((o) => o.userId === u.id) ?? { n: 0, amount: 0 } }));
}

export async function setUserState(adminId: number, userId: number, patch: { banned?: boolean; role?: "user" | "admin" }) {
  assert(userId !== adminId, 400, "不能修改自己的账号状态");
  const db = await getDb();
  const set: Partial<typeof s.users.$inferInsert> = {};
  if (patch.banned !== undefined) set.bannedAt = patch.banned ? new Date() : null;
  if (patch.role) set.role = patch.role;
  await db.update(s.users).set(set).where(eq(s.users.id, userId));
  await log(adminId, "update_user", `user:${userId}`, JSON.stringify(patch));
}

/* ── orders ── */

export async function adminOrders(f: { kind?: string; status?: string; q?: string }) {
  const db = await getDb();
  const conds = [];
  if (f.kind) conds.push(eq(s.orders.kind, f.kind));
  if (f.status) conds.push(eq(s.orders.status, f.status));
  if (f.q) conds.push(or(ilike(s.orders.orderNo, `%${f.q}%`), ilike(s.users.phone, `%${f.q}%`), ilike(s.users.nickname, `%${f.q}%`)));
  const rows = await db
    .select({ order: s.orders, buyer: { nickname: s.users.nickname, phone: s.users.phone }, event: { title: s.events.title }, org: { name: s.organizations.name } })
    .from(s.orders)
    .innerJoin(s.users, eq(s.users.id, s.orders.userId))
    .leftJoin(s.events, eq(s.events.id, s.orders.eventId))
    .leftJoin(s.organizations, eq(s.organizations.id, s.orders.orgId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(s.orders.createdAt))
    .limit(200);
  const ids = rows.filter((r) => r.order.kind === "mall").map((r) => r.order.id);
  const items = ids.length ? await db.select().from(s.orderItems).where(inArray(s.orderItems.orderId, ids)) : [];
  return rows.map((r) => ({ ...r, items: items.filter((i) => i.orderId === r.order.id) }));
}

/* ── community moderation ── */

export async function adminPosts(f: { status?: string; q?: string }) {
  const db = await getDb();
  const conds = [];
  if (f.status) conds.push(eq(s.posts.status, f.status));
  if (f.q) conds.push(ilike(s.posts.content, `%${f.q}%`));
  return db
    .select({ post: s.posts, author: { id: s.users.id, nickname: s.users.nickname, phone: s.users.phone } })
    .from(s.posts)
    .innerJoin(s.users, eq(s.users.id, s.posts.userId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(desc(s.posts.createdAt))
    .limit(200);
}

export async function moderatePost(adminId: number, postId: number, patch: { status?: "normal" | "hidden"; pinned?: boolean }, reason?: string) {
  const db = await getDb();
  const [p] = await db.update(s.posts).set(patch).where(eq(s.posts.id, postId)).returning();
  assert(p, 404, "内容不存在");
  if (patch.status === "hidden") {
    await notify(p.userId, "system", "你的动态已被隐藏", `你发布的动态因「${reason || "违反社区规范"}」已被隐藏`);
  }
  await log(adminId, "moderate_post", `post:${postId}`, JSON.stringify({ ...patch, reason }));
}

/* ── ops: banners, tags, broadcast ── */

export async function adminBanners() {
  const db = await getDb();
  return db.select().from(s.banners).orderBy(asc(s.banners.position), asc(s.banners.sort));
}

export async function saveBanner(input: { id?: number; position: string; title: string; image: string; link?: string; sort: number; enabled: boolean }) {
  assert(input.title.trim() && input.image, 400, "请填写标题并上传图片");
  const db = await getDb();
  const values = { position: input.position, title: input.title.trim(), image: input.image, link: input.link || null, sort: input.sort, enabled: input.enabled };
  if (input.id) {
    const [u] = await db.update(s.banners).set(values).where(eq(s.banners.id, input.id)).returning();
    return u;
  }
  const [c] = await db.insert(s.banners).values(values).returning();
  return c;
}

export async function deleteBanner(id: number) {
  const db = await getDb();
  await db.delete(s.banners).where(eq(s.banners.id, id));
}

export async function adminTags() {
  const db = await getDb();
  return db.select().from(s.eventTags).orderBy(asc(s.eventTags.sort));
}

export async function saveTag(input: { id?: number; name: string; sort: number; enabled: boolean }) {
  assert(input.name.trim().length >= 1 && input.name.length <= 10, 400, "标签名称 1-10 个字");
  const db = await getDb();
  if (input.id) {
    const [u] = await db.update(s.eventTags).set({ name: input.name.trim(), sort: input.sort, enabled: input.enabled }).where(eq(s.eventTags.id, input.id)).returning();
    return u;
  }
  const [c] = await db.insert(s.eventTags).values({ name: input.name.trim(), sort: input.sort, enabled: input.enabled }).returning();
  return c;
}

export async function deleteTag(id: number) {
  const db = await getDb();
  await db.delete(s.eventTags).where(eq(s.eventTags.id, id));
}

export async function broadcast(adminId: number, title: string, content: string, link?: string) {
  assert(title.trim() && content.trim(), 400, "请填写公告标题和内容");
  const db = await getDb();
  const ids = await db.select({ id: s.users.id }).from(s.users).where(isNull(s.users.bannedAt));
  const n = await notifyMany(ids.map((u) => u.id), "system", title.trim(), content.trim(), link || undefined);
  await log(adminId, "broadcast", "all", title);
  return { sent: n };
}

export async function recentAuditLogs(limit = 30) {
  const db = await getDb();
  return db
    .select({ log: s.auditLogs, operator: { nickname: s.users.nickname } })
    .from(s.auditLogs)
    .leftJoin(s.users, eq(s.users.id, s.auditLogs.operatorId))
    .orderBy(desc(s.auditLogs.createdAt))
    .limit(limit);
}
