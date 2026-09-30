import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";
import { and, desc, eq, inArray, lt, sql } from "drizzle-orm";
import QRCode from "qrcode";
import { getDb, schema as s } from "../db";
import type { Ticket } from "../db/schema";
import { assert } from "../errors";
import { appSecret } from "../secret";
import { QR_TTL_SECONDS, type VerifyFailReason } from "@/shared/constants";

/** Lazily flip unused tickets past their validity window to "expired". */
async function expireTickets(userId?: number) {
  const db = await getDb();
  const conds = [eq(s.tickets.status, "unused"), lt(s.tickets.validUntil, new Date())];
  if (userId) conds.push(eq(s.tickets.userId, userId));
  await db.update(s.tickets).set({ status: "expired" }).where(and(...conds));
}

export async function listMyTickets(userId: number, kind?: "event" | "pickup") {
  await expireTickets(userId);
  const db = await getDb();
  const conds = [eq(s.tickets.userId, userId)];
  if (kind) conds.push(eq(s.tickets.kind, kind));
  const rows = await db.select().from(s.tickets).where(and(...conds)).orderBy(desc(s.tickets.createdAt));
  const eventIds = [...new Set(rows.map((r) => r.eventId).filter((x): x is number => !!x))];
  const evs = eventIds.length ? await db.select().from(s.events).where(inArray(s.events.id, eventIds)) : [];
  const order: Record<string, number> = { unused: 0, used: 1, expired: 2, refunded: 3 };
  return rows
    .map((t) => ({ ticket: t, event: evs.find((e) => e.id === t.eventId) ?? null }))
    .sort((a, b) => order[a.ticket.status] - order[b.ticket.status]);
}

export async function getTicketByCode(code: string, userId: number) {
  await expireTickets(userId);
  const db = await getDb();
  const [t] = await db.select().from(s.tickets).where(and(eq(s.tickets.code, code), eq(s.tickets.userId, userId)));
  if (!t) return null;
  const [ev] = t.eventId ? await db.select().from(s.events).where(eq(s.events.id, t.eventId)) : [null];
  const [org] = await db.select().from(s.organizations).where(eq(s.organizations.id, t.orgId));
  const [order] = await db.select().from(s.orders).where(eq(s.orders.id, t.orderId));
  return { ticket: t, event: ev ?? null, org: org ?? null, order: order ?? null };
}

/* ───────── dynamic QR ───────── */

function sign(code: string, ts: number) {
  return createHmac("sha256", appSecret()).update(`${code}:${ts}`).digest("hex").slice(0, 16);
}

/** QR payload `SLZT:<code>:<unix ts>:<sig>` — valid for QR_TTL_SECONDS, so screenshots go stale. */
export async function ticketQr(code: string, format: "svg" | "png" = "svg") {
  const ts = Math.floor(Date.now() / 1000);
  const payload = `SLZT:${code}:${ts}:${sign(code, ts)}`;
  const opts = { margin: 1, errorCorrectionLevel: "M" as const, color: { dark: "#1f1f1f", light: "#ffffff" } };
  const expiresAt = (ts + QR_TTL_SECONDS) * 1000;
  if (format === "png") return { payload, png: await QRCode.toDataURL(payload, { ...opts, width: 480 }), expiresAt };
  return { payload, svg: await QRCode.toString(payload, { ...opts, type: "svg" }), expiresAt };
}

type Parsed = { code: string } | { error: VerifyFailReason; message: string; code: string };

export function parseScan(text: string): Parsed {
  const raw = text.trim();
  if (raw.startsWith("SLZT:")) {
    const [, code, tsStr, sig] = raw.split(":");
    const ts = Number(tsStr);
    const expected = sign(code ?? "", ts);
    const ok = sig && sig.length === expected.length && timingSafeEqual(Buffer.from(sig), Buffer.from(expected));
    if (!ok) return { error: "invalid", message: "二维码签名无效", code: code ?? raw };
    if (Date.now() / 1000 - ts > QR_TTL_SECONDS) return { error: "expired", message: "二维码已过期，请让用户刷新电子票二维码", code };
    return { code };
  }
  return { code: raw.toUpperCase() };
}

/* ───────── verification ───────── */

export interface VerifyResult {
  success: boolean;
  reason?: VerifyFailReason;
  message: string;
  code: string;
  ticket?: Ticket;
  holder?: string;
  verifiedAt: Date;
  gate: string;
  recordId: number;
}

export async function verifyCode(opts: { text: string; operatorId: number; orgIds: number[]; admin?: boolean; gate: string }): Promise<VerifyResult> {
  const db = await getDb();
  const parsed = parseScan(opts.text);
  assert(parsed.code, 400, "请输入核销码");
  const now = new Date();
  const record = async (success: boolean, reason: VerifyFailReason | null, ticket?: Ticket) =>
    (
      await db
        .insert(s.verifications)
        .values({
          code: parsed.code,
          ticketId: ticket?.id,
          orgId: ticket?.orgId ?? opts.orgIds[0] ?? null,
          operatorId: opts.operatorId,
          success,
          reason,
          gate: opts.gate,
        })
        .returning()
    )[0];
  const fail = async (reason: VerifyFailReason, message: string, ticket?: Ticket): Promise<VerifyResult> => {
    const r = await record(false, reason, ticket);
    return { success: false, reason, message, code: parsed.code, ticket, verifiedAt: now, gate: opts.gate, recordId: r.id };
  };

  if ("error" in parsed) return fail(parsed.error, parsed.message);
  const [t] = await db.select().from(s.tickets).where(eq(s.tickets.code, parsed.code));
  if (!t) return fail("invalid", "该核销码不存在或已失效");
  if (!opts.admin && !opts.orgIds.includes(t.orgId)) return fail("forbidden", "该凭证不属于您的门店/赛事，无权核销", t);
  if (t.status === "used") return fail("used", `该凭证已于 ${t.usedAt?.toLocaleString("zh-CN", { timeZone: "Asia/Shanghai" })} 核销，无法重复核销`, t);
  if (t.status === "refunded") return fail("invalid", "该凭证对应订单已退款", t);
  if (t.status === "expired" || (t.validUntil && t.validUntil.getTime() < now.getTime())) {
    if (t.status === "unused") await db.update(s.tickets).set({ status: "expired" }).where(eq(s.tickets.id, t.id));
    return fail("expired", "该凭证已超过有效期", t);
  }
  const [order] = await db.select().from(s.orders).where(eq(s.orders.id, t.orderId));
  if (order?.status === "refunding") return fail("invalid", "该订单正在退款中，暂不可核销", t);
  if (order?.auditStatus === "rejected") return fail("invalid", "该报名未通过审核", t);

  const [used] = await db
    .update(s.tickets)
    .set({ status: "used", usedAt: now, usedBy: opts.operatorId, usedGate: opts.gate })
    .where(and(eq(s.tickets.id, t.id), eq(s.tickets.status, "unused")))
    .returning();
  if (!used) return fail("used", "该凭证刚刚已被核销", t);
  if (t.kind === "pickup" && order) {
    await db.update(s.orders).set({ status: "completed" }).where(and(eq(s.orders.id, order.id), eq(s.orders.status, "paid")));
  }
  const r = await record(true, null, used);
  return { success: true, message: "核销成功", code: parsed.code, ticket: used, holder: used.holderName, verifiedAt: now, gate: opts.gate, recordId: r.id };
}

export async function listVerifications(orgIds: number[] | "all", limit = 50) {
  const db = await getDb();
  const rows = await db
    .select({ v: s.verifications, t: s.tickets, op: { nickname: s.users.nickname } })
    .from(s.verifications)
    .leftJoin(s.tickets, eq(s.tickets.id, s.verifications.ticketId))
    .leftJoin(s.users, eq(s.users.id, s.verifications.operatorId))
    .where(orgIds === "all" ? undefined : orgIds.length ? inArray(s.verifications.orgId, orgIds) : sql`false`)
    .orderBy(desc(s.verifications.createdAt))
    .limit(limit);
  return rows;
}

export async function getVerification(id: number) {
  const db = await getDb();
  const [row] = await db
    .select({ v: s.verifications, t: s.tickets, op: { nickname: s.users.nickname } })
    .from(s.verifications)
    .leftJoin(s.tickets, eq(s.tickets.id, s.verifications.ticketId))
    .leftJoin(s.users, eq(s.users.id, s.verifications.operatorId))
    .where(eq(s.verifications.id, id));
  return row ?? null;
}
