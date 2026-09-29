import Link from "next/link";
import { ChevronRight, ShoppingCart, Store, Ticket } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { listBanners } from "@/server/services/events";
import { cartCount, listProducts } from "@/server/services/mall";
import { stubCount } from "@/server/services/users";
import { Carousel } from "@/components/carousel";
import { SearchBox } from "@/components/filters";
import { ProductCard } from "@/components/product";
import { Capsule } from "@/components/client";
import { Mascot } from "@/components/mascot";
import { Empty, LinkButton, cn } from "@/components/ui";
import { UserTabBar } from "@/components/tabbar";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@/shared/constants";
import { Suspense } from "react";

export const metadata = { title: "石榴籽商城" };

const CAT_ICON: Record<ProductCategory, string> = { ethnic: "🧣", farm: "🍎", culture: "👜", toys: "🏀", jersey: "👕", food: "🍢" };

export default async function MallPage({ searchParams }: { searchParams: Promise<{ category?: string; stub?: string; q?: string }> }) {
  const sp = await searchParams;
  const user = await getCurrentUser();
  const filtering = !!(sp.category || sp.q || sp.stub);
  const [banners, stubProducts, hot, filtered, cart, stubs] = await Promise.all([
    listBanners("mall"),
    listProducts({ stub: true, limit: 8 }),
    listProducts({ sort: "sales", limit: 20 }),
    filtering ? listProducts({ category: sp.category, q: sp.q, stub: sp.stub === "1" }) : Promise.resolve([]),
    user ? cartCount(user.id) : Promise.resolve(0),
    user ? stubCount(user.id) : Promise.resolve(0),
  ]);

  return (
    <div className="pb-4">
      <div className="bg-brand-gradient px-4 pt-2 pb-3 text-white">
        <div className="flex h-10 items-center justify-between">
          <h1 className="text-[20px] font-bold">石榴籽商城</h1>
          <Capsule dark />
        </div>
        <div className="mt-2 flex items-center gap-2">
          <div className="flex-1 text-ink">
            <Suspense>
              <SearchBox placeholder="搜索民族好物、篮球周边、票根福利" />
            </Suspense>
          </div>
          <Link href="/cart" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/20" aria-label="购物车">
            <ShoppingCart size={20} />
            {cart > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-white px-1 text-center text-[10px] leading-4 font-bold text-brand-500">{cart}</span>}
          </Link>
        </div>
      </div>

      <div className="space-y-3 px-3 pt-3">
        {!filtering && <Carousel slides={banners} aspect="aspect-[805/338]" />}

        <div className="grid grid-cols-4 gap-2 rounded-card bg-white p-3 shadow-card">
          {(Object.keys(PRODUCT_CATEGORIES) as ProductCategory[]).map((k) => (
            <Link key={k} href={sp.category === k ? "/mall" : `/mall?category=${k}`} className={cn("flex flex-col items-center gap-1 rounded-xl py-1.5", sp.category === k && "bg-brand-50")}>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-orange-50 text-2xl">{CAT_ICON[k]}</span>
              <span className="text-[12px]">{PRODUCT_CATEGORIES[k]}</span>
            </Link>
          ))}
          <Link href="/tickets?tab=pickup" className="flex flex-col items-center gap-1 py-1.5">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-50 to-pink-50">
              <Store className="text-brand-500" />
            </span>
            <span className="text-[12px]">到店核销</span>
          </Link>
          <Link href="/mall?stub=1" className="flex flex-col justify-center rounded-xl bg-gradient-to-br from-brand-50 to-white px-2 ring-1 ring-brand-200">
            <span className="text-[12px] font-bold text-brand-500">票根福利中心</span>
            <span className="text-[10px] text-muted">{stubs > 0 ? `已绑定 ${stubs} 张票根` : "绑定票根享专属福利"}</span>
          </Link>
        </div>

        {filtering ? (
          <>
            <div className="flex items-center justify-between px-1">
              <p className="font-bold">{sp.stub ? "🎟 票根专享好物" : sp.category ? PRODUCT_CATEGORIES[sp.category as ProductCategory] : `“${sp.q}” 的搜索结果`}</p>
              <Link href="/mall" className="text-xs text-muted">
                清除筛选
              </Link>
            </div>
            {sp.stub && (
              <div className="flex items-center gap-2 rounded-xl bg-brand-50 px-3 py-2.5 text-[12px] text-brand-600">
                <Ticket size={16} />
                {stubs > 0 ? `你有 ${stubs} 张票根，下单自动享受票根立减` : "购买赛事门票即可获得票根，享受商品立减"}
              </div>
            )}
            {filtered.length ? (
              <div className="grid grid-cols-2 gap-2.5">
                {filtered.map((p) => (
                  <ProductCard key={p.id} p={p} />
                ))}
              </div>
            ) : (
              <Empty title="没有找到相关商品" />
            )}
          </>
        ) : (
          <>
            <div className="rounded-card bg-white p-3.5 shadow-card">
              <div className="mb-2.5 flex items-center justify-between">
                <h2 className="font-bold">🎟 票根专享好物</h2>
                <Link href="/mall?stub=1" className="flex items-center text-xs text-muted">
                  查看全部 <ChevronRight size={14} />
                </Link>
              </div>
              <div className="no-scrollbar -mx-3.5 flex gap-2.5 overflow-x-auto px-3.5">
                {stubProducts.map((p) => (
                  <ProductCard key={p.id} p={p} className="w-[136px] shrink-0 ring-1 ring-line" />
                ))}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {[
                { t: "石榴籽之家", d: "家的温暖 好物相伴", href: "/mall?category=culture", c: "from-rose-50 to-pink-100" },
                { t: "石榴籽运动家", d: "热爱运动 自在开场", href: "/mall?category=toys", c: "from-sky-50 to-blue-100" },
                { t: "石榴籽民族仔", d: "民族特色 潮趣宝藏", href: "/mall?category=ethnic", c: "from-amber-50 to-orange-100" },
              ].map((x) => (
                <Link key={x.t} href={x.href} className={`relative overflow-hidden rounded-2xl bg-gradient-to-br p-2.5 ${x.c}`}>
                  <p className="text-[13px] font-bold">{x.t}</p>
                  <p className="text-[10px] text-muted">{x.d}</p>
                  <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] text-brand-500">去看看 ›</span>
                  <Mascot size={36} className="absolute -right-1 -bottom-1" />
                </Link>
              ))}
            </div>

            <h2 className="px-1 pt-1 font-bold">石榴籽推荐</h2>
            <div className="grid grid-cols-2 gap-2.5">
              {hot.map((p) => (
                <ProductCard key={p.id} p={p} />
              ))}
            </div>
          </>
        )}

        {stubs === 0 && (
          <div className="flex items-center gap-3 rounded-card bg-gradient-to-r from-brand-50 to-white p-3.5 shadow-card">
            <Ticket className="text-brand-500" />
            <div className="flex-1">
              <p className="text-[14px] font-bold">绑定票根享更多福利</p>
              <p className="text-[11px] text-muted">购买启幕赛门票，解锁专属折扣、积分加倍等权益！</p>
            </div>
            <LinkButton href="/events" size="sm" variant="outline">
              去购票
            </LinkButton>
          </div>
        )}
      </div>
      <UserTabBar active="mall" cartCount={cart} />
    </div>
  );
}
