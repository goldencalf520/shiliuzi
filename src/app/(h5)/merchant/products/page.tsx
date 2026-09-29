import Link from "next/link";
import { Plus } from "lucide-react";
import { pageOrg } from "@/server/auth";
import { merchantProducts } from "@/server/services/merchant";
import { ApiButton, NavBar } from "@/components/client";
import { Badge, Empty, Img, Price, btnClass, cn } from "@/components/ui";
import { MerchantTabBar } from "@/components/tabbar";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/shared/constants";
import { yuanShort } from "@/shared/format";

export const metadata = { title: "商品管理" };

export default async function MerchantProducts({ searchParams }: { searchParams: Promise<{ low?: string }> }) {
  const { low } = await searchParams;
  const { org } = await pageOrg("merchant", "/merchant/products");
  let list = await merchantProducts(org.id);
  if (low) list = list.filter((p) => p.stock <= 20);
  return (
    <div className="pb-4">
      <NavBar title={low ? "库存预警商品" : "商品管理"} tone="brand" back={false} />
      <div className="space-y-2.5 px-3 pt-3">
        <Link href="/merchant/products/new" className={cn(btnClass("primary", "md"), "w-full")}>
          <Plus size={18} /> 发布新商品
        </Link>
        {list.length === 0 && <Empty title="暂无商品" />}
        {list.map((p) => (
          <div key={p.id} className="flex gap-3 rounded-card bg-white p-3 shadow-card">
            <Img src={p.images[0]} className="h-20 w-20 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-1.5">
                <p className="line-clamp-1 flex-1 font-semibold">{p.title}</p>
                <Badge tone={p.status === "on" ? "green" : "gray"}>{p.status === "on" ? "在售" : "已下架"}</Badge>
              </div>
              <p className="mt-0.5 text-xs text-muted">
                {PRODUCT_CATEGORIES[p.category as ProductCategory]} · ID {p.id}
              </p>
              <div className="mt-1 flex items-center gap-2 text-xs">
                <Price cents={p.price} size="sm" />
                {p.stubDiscount > 0 && <Badge tone="brand">票根立减 ¥{yuanShort(p.stubDiscount)}</Badge>}
              </div>
              <p className={cn("text-xs", p.stock <= 20 ? "text-brand-500" : "text-muted")}>
                库存 {p.stock} · 已售 {p.sold}
              </p>
              <div className="mt-2 flex justify-end gap-2">
                <Link href={`/merchant/products/${p.id}`} className={btnClass("ghost", "xs")}>
                  编辑
                </Link>
                <ApiButton path={`/merchant/products/${p.id}`} method="PATCH" body={{ status: p.status === "on" ? "off" : "on" }} variant={p.status === "on" ? "danger" : "outline"} size="xs" success={p.status === "on" ? "已下架" : "已上架"}>
                  {p.status === "on" ? "下架" : "上架"}
                </ApiButton>
              </div>
            </div>
          </div>
        ))}
      </div>
      <MerchantTabBar active="products" />
    </div>
  );
}
