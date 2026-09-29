import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Ticket } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { cartCount, getProduct } from "@/server/services/mall";
import { stubCount } from "@/server/services/users";
import { NavBar } from "@/components/client";
import { Gallery } from "@/components/community";
import { ShareButton } from "@/components/event-client";
import { ProductBuy, ProductTabs } from "@/components/mall-client";
import { Badge, Img, Price, cn } from "@/components/ui";
import { yuan, yuanShort, compactNum } from "@/shared/format";

export const metadata = { title: "商品详情" };

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await getCurrentUser();
  const d = Number.isInteger(id) ? await getProduct(id) : null;
  if (!d || d.product.status !== "on") notFound();
  const { product: p, shop } = d;
  const [cart, stubs] = await Promise.all([user ? cartCount(user.id) : 0, user ? stubCount(user.id) : 0]);
  const real = p.images.filter((i) => !i.startsWith("emoji:"));
  return (
    <div className="pb-24">
      <NavBar title="商品详情" />
      <div className="px-3 pt-1">
        <div className="overflow-hidden rounded-card bg-white shadow-card">{real.length ? <Gallery images={real} /> : <Img src={p.images[0]} className="aspect-square w-full" />}</div>
      </div>
      <div className="space-y-3 px-3 pt-3">
        <div className="rounded-card bg-white p-4 shadow-card">
          <div className="flex items-start gap-3">
            <h1 className="flex-1 text-[18px] leading-snug font-bold">{p.title}</h1>
            <ShareButton title={p.title} className="flex flex-col items-center text-[11px] text-muted">
              <span className="text-lg">↗</span>分享
            </ShareButton>
          </div>
          <div className="mt-2 flex flex-wrap gap-1">
            {[...new Set([...p.tags, ...((p.delivery as string[]).includes("pickup") ? ["可自提"] : []), ...((p.delivery as string[]).includes("express") ? ["可快递"] : [])])].map((t) => (
              <Badge key={t} tone="brand">
                {t}
              </Badge>
            ))}
          </div>
          <div className="mt-3 flex items-end gap-2">
            <Price cents={p.price} size="lg" />
            {p.originPrice && <span className="pb-1 text-sm text-muted line-through">¥{yuan(p.originPrice)}</span>}
            <span className="ml-auto pb-1 text-xs text-muted">已售 {compactNum(p.sold)}</span>
          </div>
          {p.stubDiscount > 0 && (
            <Link href="/tickets" className={cn("mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px]", stubs > 0 ? "bg-brand-50 text-brand-600" : "bg-gray-50 text-gray-600")}>
              <Ticket size={16} className="shrink-0" />
              <span className="min-w-0 flex-1">
                石榴籽票根可抵扣 <b>{yuanShort(p.stubDiscount)}</b> 元
                {stubs > 0 && <span className="block text-[11px] opacity-80">下单自动抵扣 · 已有 {stubs} 张票根</span>}
              </span>
              <span className="flex shrink-0 items-center text-xs">
                {stubs > 0 ? "查看" : "去购票"} <ChevronRight size={14} />
              </span>
            </Link>
          )}
        </div>

        {shop && (
          <div className="flex items-center gap-3 rounded-card bg-white p-3.5 shadow-card">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-gradient text-sm font-bold text-white">{shop.name.slice(0, 2)}</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 font-semibold">
                {shop.name} {shop.verified && <Badge tone="brand">官方</Badge>}
              </p>
              <p className="text-xs text-muted">
                评分 {(p.rating / 10).toFixed(1)} · 商品 {d.productCount}
              </p>
            </div>
            <Link href="/mall" className="rounded-full border border-brand-400 px-3 py-1 text-xs text-brand-500">
              进店逛逛 ›
            </Link>
          </div>
        )}

        <ProductBuy
          loggedIn={!!user}
          cartCount={cart}
          product={{ id: p.id, stock: p.stock, sizes: p.specs.sizes, colors: p.specs.colors, delivery: p.delivery as string[] }}
        />

        <ProductTabs detail={p.detail ?? p.subtitle ?? p.title} image={real[0]} reviews={p.reviews} rating={p.rating} />
      </div>
    </div>
  );
}
