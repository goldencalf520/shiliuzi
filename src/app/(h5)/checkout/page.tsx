import { redirect } from "next/navigation";
import { inArray, eq } from "drizzle-orm";
import { pageUser } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { listAddresses, listCoupons, stubCount } from "@/server/services/users";
import { NavBar } from "@/components/client";
import { CheckoutForm } from "@/components/mall-client";

export const metadata = { title: "订单确认" };

export default async function CheckoutPage({ searchParams }: { searchParams: Promise<{ items?: string }> }) {
  const sp = await searchParams;
  const user = await pageUser(`/checkout?items=${encodeURIComponent(sp.items ?? "")}`);
  let items: { productId: number; qty: number; spec?: string; cartItemId?: number }[] = [];
  try {
    items = JSON.parse(sp.items ?? "[]");
  } catch {
    items = [];
  }
  items = items.filter((i) => Number.isInteger(i.productId) && i.qty > 0).slice(0, 50);
  if (!items.length) redirect("/cart");
  const db = await getDb();
  const prods = await db.select().from(s.products).where(inArray(s.products.id, items.map((i) => i.productId)));
  const [shop] = prods.length ? await db.select().from(s.organizations).where(eq(s.organizations.id, prods[0].orgId)) : [];
  const [addresses, coupons, stubs] = await Promise.all([listAddresses(user.id), listCoupons(user.id, { usable: true, scope: "mall" }), stubCount(user.id)]);
  const addr = addresses[0];
  return (
    <div>
      <NavBar title="购物车 / 订单确认" />
      <CheckoutForm
        lines={items
          .map((i) => {
            const p = prods.find((x) => x.id === i.productId);
            if (!p) return null;
            return { productId: p.id, title: p.title, image: p.images[0] ?? null, spec: i.spec ?? "", price: p.price, qty: i.qty, stubDiscount: p.stubDiscount, cartItemId: i.cartItemId, delivery: p.delivery as string[] };
          })
          .filter((x) => x !== null)}
        shop={shop ? { name: shop.name, address: shop.address, verified: shop.verified } : null}
        address={addr ? { id: addr.id, name: addr.name, phone: addr.phone, region: addr.region, detail: addr.detail } : null}
        coupons={coupons.map((c) => ({ id: c.id, title: c.title, amount: c.amount, minSpend: c.minSpend }))}
        stubs={stubs}
        points={user.points}
      />
    </div>
  );
}
