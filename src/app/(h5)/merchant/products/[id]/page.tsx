import { notFound } from "next/navigation";
import { and, eq } from "drizzle-orm";
import { pageOrg } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { NavBar } from "@/components/client";
import { ProductForm } from "@/components/product-form";

export const metadata = { title: "编辑商品" };

export default async function ProductEditPage({ params }: { params: Promise<{ id: string }> }) {
  const raw = (await params).id;
  const { org } = await pageOrg("merchant", `/merchant/products/${raw}`);
  if (raw === "new") {
    return (
      <div>
        <NavBar title="发布商品" />
        <ProductForm />
      </div>
    );
  }
  const db = await getDb();
  const [p] = await db.select().from(s.products).where(and(eq(s.products.id, Number(raw)), eq(s.products.orgId, org.id)));
  if (!p) notFound();
  return (
    <div>
      <NavBar title="编辑商品" />
      <ProductForm
        id={p.id}
        initial={{
          title: p.title,
          subtitle: p.subtitle ?? "",
          images: p.images,
          category: p.category,
          tags: p.tags,
          price: p.price,
          originPrice: p.originPrice,
          stubDiscount: p.stubDiscount,
          specs: p.specs,
          stock: p.stock,
          delivery: p.delivery as string[],
          detail: p.detail ?? "",
          status: p.status as "on" | "off",
        }}
      />
    </div>
  );
}
