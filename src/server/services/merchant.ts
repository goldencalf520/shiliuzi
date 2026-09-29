import "server-only";
import { and, desc, eq, gte, inArray, lt, lte, sql } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { assert } from "../errors";
import type { ProductSpecs } from "@/shared/types";

const DAY = 86400000;
const CST = 8 * 3600000;
const dayStart = (offset = 0) => new Date(Math.floor((Date.now() + CST) / DAY) * DAY - CST + offset * DAY);
const PAID = ["paid", "shipped", "completed", "refunding"];

export async function merchantDashboard(orgId: number) {
  const db = await getDb();
  const mine = and(eq(s.orders.orgId, orgId), eq(s.orders.kind, "mall"));
  const sumBetween = async (from: Date, to: Date) => {
    const [r] = await db
      .select({ revenue: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int`, orders: sql<number>`count(*)::int` })
      .from(s.orders)
      .where(and(mine, inArray(s.orders.status, PAID), gte(s.orders.paidAt, from), lt(s.orders.paidAt, to)));
    return r ?? { revenue: 0, orders: 0 };
  };
  const today = await sumBetween(dayStart(0), dayStart(1));
  const yesterday = await sumBetween(dayStart(-1), dayStart(0));
  const week = await sumBetween(dayStart(-6), dayStart(1));
  const lastWeek = await sumBetween(dayStart(-13), dayStart(-6));

  const toVerify = await db.$count(s.tickets, and(eq(s.tickets.orgId, orgId), eq(s.tickets.kind, "pickup"), eq(s.tickets.status, "unused")));
  const toShip = await db.$count(s.orders, and(mine, eq(s.orders.status, "paid"), eq(s.orders.delivery, "express")));
  const afterSale = await db.$count(s.orders, and(mine, eq(s.orders.status, "refunding")));
  const lowStock = await db.$count(s.products, and(eq(s.products.orgId, orgId), eq(s.products.status, "on"), lte(s.products.stock, 20)));
  const newOrders = await db.$count(s.orders, and(mine, eq(s.orders.status, "paid"), gte(s.orders.paidAt, dayStart(0))));

  const trendRows = await db
    .select({
      day: sql<string>`to_char(${s.orders.paidAt} at time zone 'Asia/Shanghai', 'MM-DD')`,
      revenue: sql<number>`coalesce(sum(${s.orders.payAmount}),0)::int`,
    })
    .from(s.orders)
    .where(and(mine, inArray(s.orders.status, PAID), gte(s.orders.paidAt, dayStart(-6))))
    .groupBy(sql`1`)
    .orderBy(sql`1`);
  const trend = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(dayStart(i - 6).getTime() + CST);
    const label = `${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`;
    return { day: label, revenue: trendRows.find((r) => r.day === label)?.revenue ?? 0 };
  });
  return {
    today,
    yesterday,
    week,
    lastWeek,
    toVerify,
    toShip,
    afterSale,
    lowStock,
    newOrders,
    trend,
  };
}

export async function merchantProducts(orgId: number) {
  const db = await getDb();
  return db.select().from(s.products).where(eq(s.products.orgId, orgId)).orderBy(desc(s.products.createdAt));
}

export interface ProductInput {
  title: string;
  subtitle?: string;
  images: string[];
  category: string;
  tags: string[];
  price: number;
  originPrice?: number | null;
  stubDiscount: number;
  specs: ProductSpecs;
  stock: number;
  delivery: string[];
  detail?: string;
  status: "on" | "off";
}

export async function saveProduct(orgId: number, input: ProductInput, id?: number) {
  assert(input.title.trim().length >= 2 && input.title.length <= 40, 400, "商品名称 2-40 个字");
  assert(input.price > 0, 400, "请填写售价");
  assert(input.stock >= 0, 400, "库存不正确");
  assert(input.delivery.length > 0, 400, "请选择配送方式");
  assert(input.stubDiscount >= 0 && input.stubDiscount < input.price, 400, "票根立减需小于售价");
  const db = await getDb();
  const values = {
    title: input.title.trim(),
    subtitle: input.subtitle?.trim() || null,
    images: input.images.length ? input.images : ["emoji:🎁"],
    category: input.category,
    tags: input.tags,
    price: input.price,
    originPrice: input.originPrice || null,
    stubDiscount: input.stubDiscount,
    specs: input.specs,
    stock: input.stock,
    delivery: input.delivery,
    detail: input.detail?.trim() || null,
    status: input.status,
  };
  if (id) {
    const [u] = await db.update(s.products).set(values).where(and(eq(s.products.id, id), eq(s.products.orgId, orgId))).returning();
    assert(u, 404, "商品不存在");
    return u;
  }
  const [c] = await db.insert(s.products).values({ ...values, orgId }).returning();
  return c;
}

export async function setProductStatus(orgId: number, id: number, status: "on" | "off") {
  const db = await getDb();
  const [u] = await db.update(s.products).set({ status }).where(and(eq(s.products.id, id), eq(s.products.orgId, orgId))).returning();
  assert(u, 404, "商品不存在");
}

export async function merchantOrders(orgId: number, status?: string) {
  const db = await getDb();
  const conds = [eq(s.orders.orgId, orgId), eq(s.orders.kind, "mall")];
  if (status === "toship") conds.push(eq(s.orders.status, "paid"), eq(s.orders.delivery, "express"));
  else if (status === "pickup") conds.push(eq(s.orders.status, "paid"), eq(s.orders.delivery, "pickup"));
  else if (status) conds.push(eq(s.orders.status, status));
  const rows = await db
    .select({ order: s.orders, buyer: { nickname: s.users.nickname, phone: s.users.phone } })
    .from(s.orders)
    .innerJoin(s.users, eq(s.users.id, s.orders.userId))
    .where(and(...conds))
    .orderBy(desc(s.orders.createdAt))
    .limit(100);
  const ids = rows.map((r) => r.order.id);
  const items = ids.length ? await db.select().from(s.orderItems).where(inArray(s.orderItems.orderId, ids)) : [];
  return rows.map((r) => ({ ...r, items: items.filter((i) => i.orderId === r.order.id) }));
}
