import Link from "next/link";
import type { Product } from "@/server/db/schema";
import { Img, Price, cn } from "./ui";
import { yuanShort, compactNum } from "@/shared/format";

export function ProductCard({ p, className }: { p: Product; className?: string }) {
  return (
    <Link href={`/mall/products/${p.id}`} className={cn("block overflow-hidden rounded-2xl bg-white shadow-card", className)}>
      <div className="relative">
        <Img src={p.images[0]} alt={p.title} className="aspect-square w-full" />
        {p.stubDiscount > 0 && <span className="absolute top-0 left-0 rounded-br-lg bg-brand-500 px-1.5 py-0.5 text-[10px] text-white">票根专享</span>}
      </div>
      <div className="p-2.5">
        <p className="line-clamp-1 text-[13px] font-semibold">{p.title}</p>
        {p.subtitle && <p className="line-clamp-1 text-[11px] text-muted">{p.subtitle}</p>}
        <div className="mt-1 flex items-end justify-between">
          <Price cents={p.price} size="sm" />
          <span className="text-[10px] text-muted">已售 {compactNum(p.sold)}</span>
        </div>
        {p.stubDiscount > 0 && <span className="mt-1 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-500">🎟 票根立减 ¥{yuanShort(p.stubDiscount)}</span>}
      </div>
    </Link>
  );
}
