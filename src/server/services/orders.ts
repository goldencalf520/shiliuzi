import "server-only";
import { and, desc, eq, gte, inArray, isNull, lt, sql } from "drizzle-orm";
import { getDb, schema as s, type DB } from "../db";
import type { Order, TicketType } from "../db/schema";
import { ApiError, assert } from "../errors";
import { newOrderNo, newTicketCode } from "../ids";
import { checkEligibility, eventPhase, isPurchasable, quoteRefund } from "@/shared/event";
import { ageAt } from "@/shared/idcard";
import { PAY_TIMEOUT_MINUTES, POINTS_PER_YUAN } from "@/shared/constants";
import { yuan } from "@/shared/format";
import { notify } from "./messages";
import { jsapiPrepay, mockPayAllowed, requestWxRefund, wechatPayEnabled } from "../wechat";
import { stubCount } from "./users";

const MINUTE = 60000;

/* ───────── housekeeping ───────── */

/** Cancel unpaid orders past their deadline and release stock / coupons / points. */
export async function expireStaleOrders() {
  const db = await getDb();
  const stale = await db
    .select()
    .from(s.orders)
    .where(and(eq(s.orders.status, "pending"), lt(s.orders.expireAt, new Date())))
    .limit(50);
  for (const o of stale) await releaseOrder(db, o, "cancelled");
}

async function releaseOrder(db: DB, o: Order, status: "cancelled" | "refunded") {
  const [updated] = await db
    .update(s.orders)
    .set(status === "refunded" ? { status, refundedAt: new Date() } : { status })
    .where(and(eq(s.orders.id, o.id), eq(s.orders.status, o.status)))
    .returning();
  if (!updated) return; // someone else already moved it
  if (o.kind === "event" && o.ticketTypeId) {
    await db
      .update(s.ticketTypes)
      .set({ stock: sql`${s.ticketTypes.stock} + ${o.quantity}`, sold: sql`greatest(${s.ticketTypes.sold} - ${o.quantity}, 0)` })
      .where(eq(s.ticketTypes.id, o.ticketTypeId));
  }
  if (o.kind === "mall") {
    const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, o.id));
    for (const it of items) {
      await db
        .update(s.products)
        .set({ stock: sql`${s.products.stock} + ${it.qty}`, sold: sql`greatest(${s.products.sold} - ${it.qty}, 0)` })
        .where(eq(s.products.id, it.productId));
    }
  }
  if (status === "cancelled") {
    if (o.couponId) await db.update(s.coupons).set({ usedAt: null }).where(eq(s.coupons.id, o.couponId));
    if (o.pointsUsed) await db.update(s.users).set({ points: sql`${s.users.points} + ${o.pointsUsed}` }).where(eq(s.users.id, o.userId));
  }
  await db.update(s.tickets).set({ status: "refunded" }).where(and(eq(s.tickets.orderId, o.id), eq(s.tickets.status, "unused")));
}

async function lockCoupon(db: DB, userId: number, couponId: number | undefined, scope: "event" | "mall", amount: number) {
  if (!couponId) return { discount: 0, couponId: null as number | null };
  const [c] = await db.select().from(s.coupons).where(and(eq(s.coupons.id, couponId), eq(s.coupons.userId, userId)));
  assert(c, 400, "优惠券不存在");
  assert(!c.usedAt, 400, "优惠券已使用");
  assert(c.expireAt.getTime() > Date.now(), 400, "优惠券已过期");
  assert(c.scope === "all" || c.scope === scope, 400, "该优惠券不适用于当前订单");
  assert(amount >= c.minSpend, 400, `订单满 ¥${yuan(c.minSpend, 0)} 才可使用该券`);
  const [locked] = await db
    .update(s.coupons)
    .set({ usedAt: new Date() })
    .where(and(eq(s.coupons.id, couponId), isNull(s.coupons.usedAt)))
    .returning();
  assert(locked, 409, "优惠券已被使用");
  return { discount: Math.min(c.amount, amount), couponId: c.id };
}

/* ───────── event orders ───────── */

export interface EventOrderInput {
  eventId: number;
  ticketTypeId: number;
  participantIds: number[];
  quantity?: number;
  identity?: "athlete" | "audience" | "parent";
  teamName?: string;
  remark?: string;
  extra?: Record<string, string>;
  couponId?: number;
  agreed: boolean;
}

/** Everything the confirm page needs, and the same validation the order uses */
export async function prepareEventOrder(userId: number, eventId: number, ticketTypeId: number) {
  const db = await getDb();
  const [ev] = await db.select().from(s.events).where(eq(s.events.id, eventId));
  assert(ev && ev.status === "published", 404, "赛事不存在或未上架");
  const types = await db.select().from(s.ticketTypes).where(eq(s.ticketTypes.eventId, eventId));
  const tt = types.find((t) => t.id === ticketTypeId);
  assert(tt && tt.enabled, 404, "票种不存在");
  const phase = eventPhase(ev, types.filter((t) => t.enabled));
  return { ev, tt, phase };
}

function checkSaleWindow(tt: TicketType) {
  const now = Date.now();
  if (tt.saleStartAt && now < tt.saleStartAt.getTime()) throw new ApiError(400, "该票种尚未开售");
  if (tt.saleEndAt && now > tt.saleEndAt.getTime()) throw new ApiError(400, "该票种已停止售卖");
}

export async function createEventOrder(userId: number, input: EventOrderInput) {
  await expireStaleOrders();
  const db = await getDb();
  const { ev, tt, phase } = await prepareEventOrder(userId, input.eventId, input.ticketTypeId);
  assert(isPurchasable(phase), 400, phase === "soldout" ? "名额已售罄" : "当前不在报名/售票时间内");
  checkSaleWindow(tt);
  if (tt.agreementEnabled) assert(input.agreed, 400, "请先阅读并同意参赛协议");

  const [user] = await db.select().from(s.users).where(eq(s.users.id, userId));
  assert(user, 401, "请先登录");
  const needRealname = ev.realnameMode === "idcard" || ev.realnameMode === "face";
  if (needRealname) assert(user.realName, 400, "该赛事需实名认证，请先完成实名认证");

  // Holders
  const ids = [...new Set(input.participantIds)];
  const people = ids.length
    ? await db.select().from(s.participants).where(and(eq(s.participants.userId, userId), inArray(s.participants.id, ids)))
    : [];
  assert(people.length === ids.length, 400, "报名人不存在");
  for (const p of people) assert(p.verifyStatus === "verified", 400, `${p.name} 尚未完成实名核验`);

  let quantity: number;
  if (tt.mode === "team") {
    assert(people.length >= tt.teamMin && people.length <= tt.teamMax, 400, `团队人数需为 ${tt.teamMin}-${tt.teamMax} 人`);
    assert(input.teamName?.trim(), 400, "请填写团队名称");
    quantity = 1;
  } else if (people.length) {
    quantity = people.length;
  } else {
    assert(!needRealname, 400, "请选择报名人");
    quantity = Math.max(1, Math.min(10, input.quantity ?? 1));
  }
  assert(quantity <= 10, 400, "单次最多购买 10 张");

  const at = ev.startAt ?? new Date();
  for (const p of people) {
    const err = checkEligibility(tt, p, at);
    assert(!err, 400, err ?? "");
  }
  for (const f of tt.extraFields) {
    if (f.required && f.name !== "队伍名称") assert(input.extra?.[f.name]?.trim(), 400, `请填写${f.name}`);
  }

  // Duplicate registration: a participant can hold only one active entry per ticket type
  if (people.length && tt.kind === "athlete") {
    const active = await db
      .select({ name: s.orderParticipants.name, pid: s.orderParticipants.participantId })
      .from(s.orderParticipants)
      .innerJoin(s.orders, eq(s.orders.id, s.orderParticipants.orderId))
      .where(
        and(
          eq(s.orders.ticketTypeId, tt.id),
          inArray(s.orders.status, ["pending", "paid", "refunding"]),
          inArray(s.orderParticipants.participantId, ids),
        ),
      );
    assert(active.length === 0, 400, `${active[0]?.name} 已报名该组别，请勿重复报名`);
  }

  // Lock stock atomically
  const [locked] = await db
    .update(s.ticketTypes)
    .set({ stock: sql`${s.ticketTypes.stock} - ${quantity}`, sold: sql`${s.ticketTypes.sold} + ${quantity}` })
    .where(and(eq(s.ticketTypes.id, tt.id), gte(s.ticketTypes.stock, quantity)))
    .returning();
  assert(locked, 409, "名额不足，请减少数量或选择其他组别");

  const amount = tt.price * quantity;
  let coupon = { discount: 0, couponId: null as number | null };
  try {
    coupon = await lockCoupon(db, userId, input.couponId, "event", amount);
  } catch (e) {
    await db
      .update(s.ticketTypes)
      .set({ stock: sql`${s.ticketTypes.stock} + ${quantity}`, sold: sql`${s.ticketTypes.sold} - ${quantity}` })
      .where(eq(s.ticketTypes.id, tt.id));
    throw e;
  }
  const payAmount = Math.max(0, amount - coupon.discount);

  const [order] = await db
    .insert(s.orders)
    .values({
      orderNo: newOrderNo("SGZ"),
      userId,
      kind: "event",
      orgId: ev.orgId,
      eventId: ev.id,
      ticketTypeId: tt.id,
      identity: input.identity ?? (tt.kind === "athlete" ? "athlete" : "audience"),
      quantity,
      teamName: input.teamName?.trim() || null,
      remark: input.remark?.trim() || null,
      extra: input.extra ?? {},
      amount,
      discount: coupon.discount,
      payAmount,
      couponId: coupon.couponId,
      status: "pending",
      expireAt: new Date(Date.now() + PAY_TIMEOUT_MINUTES * MINUTE),
    })
    .returning();

  const holders = people.length
    ? people.map((p, i) => ({
        orderId: order.id,
        participantId: p.id,
        name: p.name,
        idNoMasked: p.idNoMasked,
        phone: p.phone,
        gender: p.gender,
        age: ageAt(p.birthDate, at),
        isCaptain: tt.mode === "team" && i === 0,
      }))
    : Array.from({ length: quantity }, () => ({
        orderId: order.id,
        participantId: null,
        name: user.realName || user.nickname,
        idNoMasked: user.idNoMasked,
        phone: user.phone,
        gender: null,
        age: null,
        isCaptain: false,
      }));
  await db.insert(s.orderParticipants).values(holders);

  if (payAmount === 0) return markOrderPaid(order.id, { payMethod: "free" });
  return order;
}

/* ───────── mall orders ───────── */

export interface MallOrderInput {
  items: { productId: number; spec?: string; qty: number; cartItemId?: number }[];
  delivery: "express" | "pickup";
  addressId?: number;
  couponId?: number;
  usePoints?: boolean;
  remark?: string;
}

export async function quoteMallOrder(userId: number, input: Pick<MallOrderInput, "items" | "usePoints">) {
  const db = await getDb();
  assert(input.items.length, 400, "请选择商品");
  const ids = [...new Set(input.items.map((i) => i.productId))];
  const prods = await db.select().from(s.products).where(inArray(s.products.id, ids));
  const byId = new Map(prods.map((p) => [p.id, p]));
  const orgIds = new Set(prods.map((p) => p.orgId));
  assert(orgIds.size <= 1, 400, "暂不支持跨店铺合并结算，请分店铺下单");
  const stubs = await stubCount(userId);
  let amount = 0;
  let stubDiscount = 0;
  const lines = input.items.map((i) => {
    const p = byId.get(i.productId);
    assert(p && p.status === "on", 400, "商品已下架");
    assert(i.qty >= 1 && i.qty <= 99, 400, "数量不正确");
    amount += p.price * i.qty;
    if (stubs > 0) stubDiscount += p.stubDiscount * i.qty;
    return { product: p, qty: i.qty, spec: i.spec ?? "" };
  });
  const [user] = await db.select({ points: s.users.points }).from(s.users).where(eq(s.users.id, userId));
  // 100 积分 = 1 元 → 1 积分 = 1 分；积分最多抵扣 20%
  const pointsPerCent = POINTS_PER_YUAN / 100;
  const maxPointsCents = Math.floor((amount - stubDiscount) * 0.2);
  const pointsCents = input.usePoints ? Math.min(Math.floor((user?.points ?? 0) / pointsPerCent), maxPointsCents) : 0;
  return {
    lines,
    orgId: prods[0]?.orgId ?? null,
    amount,
    stubs,
    stubDiscount,
    availablePoints: user?.points ?? 0,
    pointsUsed: pointsCents, // 1 point = 1 cent
    pointsDiscount: pointsCents,
  };
}

export async function createMallOrder(userId: number, input: MallOrderInput) {
  await expireStaleOrders();
  const db = await getDb();
  const q = await quoteMallOrder(userId, input);
  for (const l of q.lines) {
    assert((l.product.delivery as string[]).includes(input.delivery), 400, `${l.product.title} 不支持${input.delivery === "pickup" ? "自提" : "快递"}`);
  }
  let address = null;
  if (input.delivery === "express") {
    assert(input.addressId, 400, "请选择收货地址");
    const [a] = await db.select().from(s.addresses).where(and(eq(s.addresses.id, input.addressId), eq(s.addresses.userId, userId)));
    assert(a, 400, "收货地址不存在");
    address = { name: a.name, phone: a.phone, region: a.region, detail: a.detail };
  }

  // lock stock
  const lockedLines: typeof q.lines = [];
  for (const l of q.lines) {
    const [ok] = await db
      .update(s.products)
      .set({ stock: sql`${s.products.stock} - ${l.qty}`, sold: sql`${s.products.sold} + ${l.qty}` })
      .where(and(eq(s.products.id, l.product.id), gte(s.products.stock, l.qty)))
      .returning();
    if (!ok) {
      for (const r of lockedLines)
        await db.update(s.products).set({ stock: sql`${s.products.stock} + ${r.qty}`, sold: sql`${s.products.sold} - ${r.qty}` }).where(eq(s.products.id, r.product.id));
      throw new ApiError(409, `${l.product.title} 库存不足`);
    }
    lockedLines.push(l);
  }

  const afterStub = q.amount - q.stubDiscount;
  const coupon = await lockCoupon(db, userId, input.couponId, "mall", afterStub);
  const pointsUsed = Math.min(q.pointsUsed, Math.max(0, afterStub - coupon.discount));
  if (pointsUsed) {
    const [u] = await db
      .update(s.users)
      .set({ points: sql`${s.users.points} - ${pointsUsed}` })
      .where(and(eq(s.users.id, userId), gte(s.users.points, pointsUsed)))
      .returning();
    assert(u, 400, "积分不足");
  }
  const discount = q.stubDiscount + coupon.discount + pointsUsed;
  const payAmount = Math.max(0, q.amount - discount);

  const [order] = await db
    .insert(s.orders)
    .values({
      orderNo: newOrderNo("SLZ"),
      userId,
      kind: "mall",
      orgId: q.orgId,
      quantity: q.lines.reduce((a, l) => a + l.qty, 0),
      amount: q.amount,
      discount,
      pointsUsed,
      payAmount,
      couponId: coupon.couponId,
      remark: input.remark?.trim() || null,
      delivery: input.delivery,
      address,
      status: "pending",
      expireAt: new Date(Date.now() + PAY_TIMEOUT_MINUTES * MINUTE),
    })
    .returning();
  await db.insert(s.orderItems).values(
    q.lines.map((l) => ({
      orderId: order.id,
      productId: l.product.id,
      title: l.product.title,
      image: l.product.images[0] ?? null,
      spec: l.spec,
      price: l.product.price,
      qty: l.qty,
    })),
  );
  const cartIds = input.items.map((i) => i.cartItemId).filter((x): x is number => !!x);
  if (cartIds.length) await db.delete(s.cartItems).where(and(eq(s.cartItems.userId, userId), inArray(s.cartItems.id, cartIds)));
  if (payAmount === 0) return markOrderPaid(order.id, { payMethod: "free" });
  return order;
}

/* ───────── payment (mock WeChat Pay) ───────── */

/**
 * Pay an order. Mock channel marks it paid immediately (demo / web);
 * "wxpay" returns wx.requestPayment params — the order is marked paid by the signed WeChat Pay callback.
 */
export async function payOrder(userId: number, orderId: number, channel: "mock" | "wxpay" = "mock") {
  await expireStaleOrders();
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(and(eq(s.orders.id, orderId), eq(s.orders.userId, userId)));
  assert(o, 404, "订单不存在");
  assert(o.status === "pending", 400, o.status === "cancelled" ? "订单已超时取消，请重新下单" : "订单状态不支持支付");
  if (channel === "wxpay" && wechatPayEnabled()) {
    const [u] = await db.select({ openid: s.users.wxOpenid }).from(s.users).where(eq(s.users.id, userId));
    assert(u?.openid, 400, "请使用微信登录后再支付");
    let description = "石榴籽订单";
    if (o.eventId) {
      const [ev] = await db.select({ title: s.events.title }).from(s.events).where(eq(s.events.id, o.eventId));
      description = ev?.title ?? description;
    } else {
      const items = await db.select({ title: s.orderItems.title }).from(s.orderItems).where(eq(s.orderItems.orderId, o.id));
      description = items.map((i) => i.title).join("、") || description;
    }
    const payment = await jsapiPrepay({ orderNo: o.orderNo, description, amount: o.payAmount, openid: u.openid, expireAt: o.expireAt });
    return { order: o, payment };
  }
  assert(mockPayAllowed(), 400, "请在微信小程序中完成支付");
  const paid = await markOrderPaid(o.id, { payMethod: "wechat" });
  return { order: paid, payment: null };
}

/** Transition a pending order to paid and run all side effects (tickets, points, coupons, messages). Idempotent. */
export async function markOrderPaid(orderId: number, pay: { payMethod: string; tradeNo?: string; amount?: number }) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, orderId));
  assert(o, 404, "订单不存在");
  if (o.status !== "pending") {
    // Already processed (duplicate callback) — nothing to do
    if (o.paidAt) return o;
    // Paid after local timeout: WeChat still took the money, so honour it
    assert(o.status === "cancelled" && pay.tradeNo, 409, "订单状态已变化，请刷新");
  }
  if (pay.amount != null) assert(pay.amount === o.payAmount, 400, "支付金额与订单不一致");
  const userId = o.userId;

  const now = new Date();
  let auditStatus = o.auditStatus;
  let tt: TicketType | undefined;
  if (o.kind === "event" && o.ticketTypeId) {
    [tt] = await db.select().from(s.ticketTypes).where(eq(s.ticketTypes.id, o.ticketTypeId));
    auditStatus = tt?.needQualification ? "pending" : "none";
  }
  const [paid] = await db
    .update(s.orders)
    .set({ status: "paid", paidAt: now, payMethod: pay.payMethod, payTradeNo: pay.tradeNo ?? null, auditStatus })
    .where(and(eq(s.orders.id, o.id), eq(s.orders.status, o.status)))
    .returning();
  assert(paid, 409, "订单状态已变化，请刷新");

  // points: 1 point per yuan paid
  await db.update(s.users).set({ points: sql`${s.users.points} + ${Math.floor(o.payAmount / 100)}` }).where(eq(s.users.id, userId));

  if (o.kind === "event" && o.eventId && tt) {
    const [ev] = await db.select().from(s.events).where(eq(s.events.id, o.eventId));
    const holders = await db.select().from(s.orderParticipants).where(eq(s.orderParticipants.orderId, o.id));
    const seatBase = 10 + Math.floor(Math.random() * 20);
    await db.insert(s.tickets).values(
      holders.map((h, i) => ({
        code: newTicketCode(),
        kind: "event",
        orderId: o.id,
        userId,
        orgId: ev.orgId,
        eventId: ev.id,
        ticketTypeId: tt!.id,
        title: ev.title,
        typeName: tt!.name,
        holderName: h.name,
        holderIdMasked: h.idNoMasked,
        session: tt!.kind === "athlete" ? "以赛程通知为准" : "全天通用",
        seat: tt!.kind === "vip" ? `VIP 区 ${String(seatBase % 10).padStart(2, "0")} 排 ${String(i + 1).padStart(2, "0")} 座` : tt!.kind === "audience" ? `A区 ${seatBase}排 ${String(i + 1).padStart(2, "0")}号` : null,
        validFrom: ev.startAt,
        validUntil: ev.endAt,
      })),
    );
    // 票根福利券
    await db.insert(s.coupons).values({
      userId,
      title: "票根福利券",
      scope: "mall",
      source: "stub",
      amount: 1000,
      minSpend: 5000,
      expireAt: new Date(Date.now() + 30 * 86400000),
    });
    await notify(userId, "order", "订单支付成功", `您购买的【${ev.title}】${tt.name} 已支付成功，电子票已生成`, `/orders/${o.id}`);
    if (auditStatus === "pending") {
      await notify(userId, "event", "报名资质审核中", `您提交的「${ev.title}」报名正在审核，请留意审核结果`, `/orders/${o.id}`);
    }
  }

  if (o.kind === "mall") {
    if (o.delivery === "pickup") {
      const items = await db.select().from(s.orderItems).where(eq(s.orderItems.orderId, o.id));
      const [u] = await db.select().from(s.users).where(eq(s.users.id, userId));
      await db.insert(s.tickets).values({
        code: newTicketCode(),
        kind: "pickup",
        orderId: o.id,
        userId,
        orgId: o.orgId!,
        title: items.map((i) => i.title).join("、"),
        typeName: "到店自提",
        holderName: u.realName || u.nickname,
        validUntil: new Date(Date.now() + 30 * 86400000),
      });
    }
    await notify(userId, "order", "商城订单支付成功", `订单 ${o.orderNo} 已支付，${o.delivery === "pickup" ? "请凭自提码到店领取" : "商家将尽快为您发货"}`, `/orders/${o.id}`);
  }
  return paid;
}

export async function cancelOrder(userId: number, orderId: number) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(and(eq(s.orders.id, orderId), eq(s.orders.userId, userId)));
  assert(o, 404, "订单不存在");
  assert(o.status === "pending", 400, "仅待支付订单可取消");
  await releaseOrder(db, o, "cancelled");
}

/* ───────── refunds ───────── */

export async function refundQuote(o: Order) {
  const db = await getDb();
  if (o.kind === "mall") {
    const ok = o.status === "paid";
    return { allowed: ok, ratio: 100, amount: ok ? o.payAmount : 0, reason: ok ? "未发货订单可全额退款" : "已发货订单请联系客服处理售后" };
  }
  const [tt] = await db.select().from(s.ticketTypes).where(eq(s.ticketTypes.id, o.ticketTypeId!));
  const [ev] = await db.select().from(s.events).where(eq(s.events.id, o.eventId!));
  const used = await db.$count(s.tickets, and(eq(s.tickets.orderId, o.id), eq(s.tickets.status, "used")));
  if (used > 0) return { allowed: false, ratio: 0, amount: 0, reason: "电子票已核销，不支持退款" };
  return quoteRefund(tt.refundRule, o.payAmount, ev);
}

export async function requestRefund(userId: number, orderId: number, reason: string) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(and(eq(s.orders.id, orderId), eq(s.orders.userId, userId)));
  assert(o, 404, "订单不存在");
  assert(o.status === "paid", 400, "当前订单状态不支持退款");
  const q = await refundQuote(o);
  assert(q.allowed, 400, q.reason);
  await db
    .update(s.orders)
    .set({ status: "refunding", refundAmount: q.amount, refundReason: reason || "用户申请退款" })
    .where(eq(s.orders.id, o.id));
  return { ...q };
}

/** Organizer / merchant / admin approves a refund (or refunds proactively). */
export async function processRefund(orderId: number, opts: { orgId?: number; full?: boolean; reason?: string } = {}) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, orderId));
  assert(o, 404, "订单不存在");
  if (opts.orgId) assert(o.orgId === opts.orgId, 403, "无权处理该订单");
  assert(o.status === "refunding" || o.status === "paid", 400, "当前订单状态不支持退款");
  const amount = opts.full || o.refundAmount == null ? o.payAmount : o.refundAmount;
  if (o.payMethod === "wxpay" && wechatPayEnabled() && amount > 0) {
    // Real money goes back through WeChat Pay; the refund callback only confirms completion
    await requestWxRefund({ orderNo: o.orderNo, refundNo: `${o.orderNo}R`, refund: amount, total: o.payAmount, reason: opts.reason ?? o.refundReason ?? undefined });
  }
  await db
    .update(s.orders)
    .set({ refundAmount: amount, refundReason: opts.reason ?? o.refundReason ?? "商家退款" })
    .where(eq(s.orders.id, o.id));
  await releaseOrder(db, { ...o }, "refunded");
  await notify(o.userId, "order", "退款已处理", `订单 ${o.orderNo} 已退款 ¥${yuan(amount)}，将在 1-3 个工作日内原路退回`, `/orders/${o.id}`);
}

export async function rejectRefund(orderId: number, orgId?: number) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, orderId));
  assert(o && o.status === "refunding", 400, "该订单没有待处理的退款");
  if (orgId) assert(o.orgId === orgId, 403, "无权处理该订单");
  await db.update(s.orders).set({ status: "paid", refundAmount: null }).where(eq(s.orders.id, o.id));
  await notify(o.userId, "order", "退款申请未通过", `订单 ${o.orderNo} 的退款申请未通过，如有疑问请联系主办方`, `/orders/${o.id}`);
}

/* ───────── registration audit ───────── */

export async function auditRegistration(orderId: number, approve: boolean, reason: string | undefined, orgId?: number) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, orderId));
  assert(o && o.kind === "event", 404, "报名记录不存在");
  if (orgId) assert(o.orgId === orgId, 403, "无权审核该报名");
  assert(o.auditStatus === "pending", 400, "该报名无需审核或已审核");
  assert(o.status === "paid", 400, "订单未支付");
  const [ev] = await db.select({ title: s.events.title }).from(s.events).where(eq(s.events.id, o.eventId!));
  if (approve) {
    await db.update(s.orders).set({ auditStatus: "approved" }).where(eq(s.orders.id, o.id));
    await notify(o.userId, "event", "报名审核通过", `恭喜！您的「${ev.title}」报名已通过审核，请按时参赛`, `/orders/${o.id}`);
  } else {
    await db.update(s.orders).set({ auditStatus: "rejected", auditReason: reason || "资质不符合要求" }).where(eq(s.orders.id, o.id));
    await processRefund(o.id, { full: true, reason: `报名审核未通过：${reason || "资质不符合要求"}` });
    await notify(o.userId, "event", "报名审核未通过", `您的「${ev.title}」报名未通过审核（${reason || "资质不符合要求"}），报名费将全额退回`, `/orders/${o.id}`);
  }
}

/* ───────── mall fulfilment ───────── */

export async function shipOrder(orderId: number, orgId: number, trackingNo: string) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, orderId));
  assert(o && o.kind === "mall" && o.orgId === orgId, 404, "订单不存在");
  assert(o.status === "paid" && o.delivery === "express", 400, "该订单无需发货");
  await db.update(s.orders).set({ status: "shipped", trackingNo: trackingNo || `SF${Date.now()}` }).where(eq(s.orders.id, o.id));
  await notify(o.userId, "order", "您的订单已发货", `订单 ${o.orderNo} 已发货，运单号 ${trackingNo}`, `/orders/${o.id}`);
}

export async function confirmReceipt(userId: number, orderId: number) {
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(and(eq(s.orders.id, orderId), eq(s.orders.userId, userId)));
  assert(o && o.status === "shipped", 400, "订单状态不支持确认收货");
  await db.update(s.orders).set({ status: "completed" }).where(eq(s.orders.id, o.id));
}

/* ───────── queries ───────── */

export async function getOrderDetail(orderId: number, viewer: { userId: number; orgIds?: number[]; admin?: boolean }) {
  await expireStaleOrders();
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(eq(s.orders.id, orderId));
  if (!o) return null;
  const allowed = viewer.admin || o.userId === viewer.userId || (o.orgId != null && viewer.orgIds?.includes(o.orgId));
  if (!allowed) return null;
  const [items, holders, tix] = await Promise.all([
    db.select().from(s.orderItems).where(eq(s.orderItems.orderId, o.id)),
    db.select().from(s.orderParticipants).where(eq(s.orderParticipants.orderId, o.id)),
    db.select().from(s.tickets).where(eq(s.tickets.orderId, o.id)),
  ]);
  let ev = null;
  let tt = null;
  if (o.eventId) [ev] = await db.select().from(s.events).where(eq(s.events.id, o.eventId));
  if (o.ticketTypeId) [tt] = await db.select().from(s.ticketTypes).where(eq(s.ticketTypes.id, o.ticketTypeId));
  const [org] = o.orgId ? await db.select().from(s.organizations).where(eq(s.organizations.id, o.orgId)) : [null];
  return { order: o, items, holders, tickets: tix, event: ev ?? null, ticketType: tt ?? null, org: org ?? null };
}

export type OrderDetail = NonNullable<Awaited<ReturnType<typeof getOrderDetail>>>;

export async function listMyOrders(userId: number, kind?: "event" | "mall", status?: string) {
  await expireStaleOrders();
  const db = await getDb();
  const conds = [eq(s.orders.userId, userId)];
  if (kind) conds.push(eq(s.orders.kind, kind));
  if (status === "refund") conds.push(inArray(s.orders.status, ["refunding", "refunded"]));
  else if (status) conds.push(eq(s.orders.status, status));
  const rows = await db.select().from(s.orders).where(and(...conds)).orderBy(desc(s.orders.createdAt)).limit(100);
  const orderIds = rows.map((r) => r.id);
  const eventIds = [...new Set(rows.map((r) => r.eventId).filter((x): x is number => !!x))];
  const ttIds = [...new Set(rows.map((r) => r.ticketTypeId).filter((x): x is number => !!x))];
  const [items, evs, tts] = await Promise.all([
    orderIds.length ? db.select().from(s.orderItems).where(inArray(s.orderItems.orderId, orderIds)) : [],
    eventIds.length ? db.select().from(s.events).where(inArray(s.events.id, eventIds)) : [],
    ttIds.length ? db.select().from(s.ticketTypes).where(inArray(s.ticketTypes.id, ttIds)) : [],
  ]);
  return rows.map((o) => ({
    order: o,
    items: items.filter((i) => i.orderId === o.id),
    event: evs.find((e) => e.id === o.eventId) ?? null,
    ticketType: tts.find((t) => t.id === o.ticketTypeId) ?? null,
  }));
}
