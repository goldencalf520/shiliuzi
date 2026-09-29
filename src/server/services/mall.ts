import "server-only";
import { and, asc, desc, eq, ilike, inArray, gt, or, sql } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { assert } from "../errors";

export async function listProducts(f: { q?: string; category?: string; stub?: boolean; orgId?: number; sort?: "sales" | "price" | "new"; limit?: number } = {}) {
  const db = await getDb();
  const conds = [eq(s.products.status, "on")];
  if (f.q) conds.push(or(ilike(s.products.title, `%${f.q}%`), ilike(s.products.subtitle, `%${f.q}%`))!);
  if (f.category) conds.push(eq(s.products.category, f.category));
  if (f.stub) conds.push(gt(s.products.stubDiscount, 0));
  if (f.orgId) conds.push(eq(s.products.orgId, f.orgId));
  const order = f.sort === "price" ? asc(s.products.price) : f.sort === "new" ? desc(s.products.createdAt) : desc(s.products.sold);
  const q = db.select().from(s.products).where(and(...conds)).orderBy(order);
  return f.limit ? q.limit(f.limit) : q;
}

export async function getProduct(id: number) {
  const db = await getDb();
  const [p] = await db.select().from(s.products).where(eq(s.products.id, id));
  if (!p) return null;
  const [shop] = await db.select().from(s.organizations).where(eq(s.organizations.id, p.orgId));
  const productCount = await db.$count(s.products, and(eq(s.products.orgId, p.orgId), eq(s.products.status, "on")));
  return { product: p, shop: shop ?? null, productCount };
}

export async function listCart(userId: number) {
  const db = await getDb();
  const rows = await db
    .select({ item: s.cartItems, product: s.products })
    .from(s.cartItems)
    .innerJoin(s.products, eq(s.products.id, s.cartItems.productId))
    .where(eq(s.cartItems.userId, userId))
    .orderBy(desc(s.cartItems.createdAt));
  const orgIds = [...new Set(rows.map((r) => r.product.orgId))];
  const shops = orgIds.length ? await db.select({ id: s.organizations.id, name: s.organizations.name, verified: s.organizations.verified }).from(s.organizations).where(inArray(s.organizations.id, orgIds)) : [];
  return { rows, shops };
}

export async function cartCount(userId: number) {
  const db = await getDb();
  const [r] = await db.select({ n: sql<number>`coalesce(sum(${s.cartItems.qty}),0)::int` }).from(s.cartItems).where(eq(s.cartItems.userId, userId));
  return r?.n ?? 0;
}

export async function addToCart(userId: number, productId: number, spec: string, qty: number) {
  const db = await getDb();
  const [p] = await db.select().from(s.products).where(eq(s.products.id, productId));
  assert(p && p.status === "on", 404, "商品已下架");
  assert(qty >= 1 && qty <= 99, 400, "数量不正确");
  const [existing] = await db
    .select()
    .from(s.cartItems)
    .where(and(eq(s.cartItems.userId, userId), eq(s.cartItems.productId, productId), eq(s.cartItems.spec, spec)));
  if (existing) {
    await db.update(s.cartItems).set({ qty: Math.min(99, existing.qty + qty), checked: true }).where(eq(s.cartItems.id, existing.id));
  } else {
    await db.insert(s.cartItems).values({ userId, productId, spec, qty });
  }
  return { count: await cartCount(userId) };
}

export async function updateCartItem(userId: number, id: number, patch: { qty?: number; checked?: boolean }) {
  const db = await getDb();
  const set: Partial<typeof s.cartItems.$inferInsert> = {};
  if (patch.qty !== undefined) {
    assert(patch.qty >= 1 && patch.qty <= 99, 400, "数量不正确");
    set.qty = patch.qty;
  }
  if (patch.checked !== undefined) set.checked = patch.checked;
  await db.update(s.cartItems).set(set).where(and(eq(s.cartItems.id, id), eq(s.cartItems.userId, userId)));
}

export async function setAllChecked(userId: number, checked: boolean) {
  const db = await getDb();
  await db.update(s.cartItems).set({ checked }).where(eq(s.cartItems.userId, userId));
}

export async function removeCartItems(userId: number, ids: number[]) {
  const db = await getDb();
  if (!ids.length) return;
  await db.delete(s.cartItems).where(and(eq(s.cartItems.userId, userId), inArray(s.cartItems.id, ids)));
}
