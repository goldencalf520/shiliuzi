import { useDidShow } from "@tarojs/taro";
import { Image, Input, ScrollView, Swiper, SwiperItem, Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api, assetUrl, getToken } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go, openWebLink, takeTabQuery } from "@/lib/nav";
import { toQuery } from "@/lib/qs";
import { Button, Empty, Icon, Loading, Mascot, cn } from "@/components/ui";
import { ProductCard } from "@/components/biz";
import type { Product } from "@/lib/types";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@shared/constants";

const CAT_ICON: Record<ProductCategory, string> = { ethnic: "🧣", farm: "🍎", culture: "👜", toys: "🏀", jersey: "👕", food: "🍢" };

export default function Mall() {
  const [filter, setFilter] = useState<{ category?: string; stub?: string; q?: string }>({});
  const [q, setQ] = useState("");
  useDidShow(() => {
    const incoming = takeTabQuery("/pages/mall/index");
    if (Object.keys(incoming).length) setFilter(incoming);
  });
  const filtering = !!(filter.category || filter.stub || filter.q);
  const { data, loading, reload } = usePageData(async () => {
    const logged = !!getToken();
    const [banners, stubProducts, hot, filtered, cart, summary] = await Promise.all([
      api<{ id: number; title: string; image: string; link: string | null }[]>("/app/banners?position=mall"),
      api<Product[]>("/products?stub=1&limit=8"),
      api<Product[]>("/products?sort=sales&limit=20"),
      filtering ? api<Product[]>(`/products?${toQuery(filter)}`) : Promise.resolve([] as Product[]),
      logged ? api<{ rows: { item: { qty: number } }[] }>("/cart", { silent401: true }).catch(() => null) : Promise.resolve(null),
      logged ? api<{ stubs: number }>("/me/summary", { silent401: true }).catch(() => null) : Promise.resolve(null),
    ]);
    return { banners, stubProducts, hot, filtered, cartCount: cart?.rows.reduce((a, r) => a + r.item.qty, 0) ?? 0, stubs: summary?.stubs ?? 0 };
  });
  const key = toQuery(filter);
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (loading && !data) return <Loading />;
  const d = data!;
  return (
    <View className="min-h-screen pb-6">
      <View className="bg-brand-gradient px-4 pt-1 pb-3">
        <View className="flex items-center gap-2">
          <View className="flex h-10 flex-1 items-center gap-2 rounded-full bg-white px-4">
            <Icon name="search" size={16} color="#9ca3af" />
            <Input value={q} confirmType="search" placeholder="搜索民族好物、篮球周边、票根福利" className="flex-1 text-[14px]" onInput={(e) => setQ(e.detail.value)} onConfirm={() => setFilter(q ? { q } : {})} />
          </View>
          <View className="relative flex h-10 w-10 items-center justify-center rounded-full bg-white/20" onClick={() => go("/package-mall/pages/cart/index")}>
            <Icon name="shopping-cart" size={20} color="#fff" />
            {d.cartCount > 0 && <Text className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-white px-1 text-center text-[10px] leading-4 font-bold text-brand-500">{d.cartCount}</Text>}
          </View>
        </View>
      </View>

      <View className="px-3 pt-3">
        {!filtering && d.banners.length > 0 && (
          <Swiper className="mb-3 h-[150px] overflow-hidden rounded-card" autoplay circular indicatorDots>
            {d.banners.map((b) => (
              <SwiperItem key={b.id} onClick={() => openWebLink(b.link)}>
                <Image src={assetUrl(b.image)} mode="aspectFill" className="h-full w-full" />
              </SwiperItem>
            ))}
          </Swiper>
        )}

        <View className="flex flex-wrap rounded-card bg-white p-2 shadow-card">
          {(Object.keys(PRODUCT_CATEGORIES) as ProductCategory[]).map((k) => (
            <View key={k} className={cn("flex w-1/4 flex-col items-center gap-1 rounded-xl py-2", filter.category === k && "bg-brand-50")} onClick={() => setFilter(filter.category === k ? {} : { category: k })}>
              <View className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-50 to-orange-50 text-[24px]">{CAT_ICON[k]}</View>
              <Text className="text-[12px]">{PRODUCT_CATEGORIES[k]}</Text>
            </View>
          ))}
          <View className="flex w-1/4 flex-col items-center gap-1 py-2" onClick={() => go("/package-order/pages/ticket-list/index?tab=pickup")}>
            <View className="flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br from-rose-50 to-pink-50">
              <Icon name="store" size={22} color="#fc2a74" />
            </View>
            <Text className="text-[12px]">到店核销</Text>
          </View>
          <View className="flex w-1/4 flex-col justify-center rounded-xl border border-solid border-brand-200 bg-brand-50 px-2" onClick={() => setFilter({ stub: "1" })}>
            <Text className="text-[12px] font-bold text-brand-500">票根福利中心</Text>
            <Text className="text-[10px] text-muted">{d.stubs > 0 ? `已绑定 ${d.stubs} 张` : "绑定票根享福利"}</Text>
          </View>
        </View>

        {filtering ? (
          <>
            <View className="mt-3 flex items-center justify-between px-1">
              <Text className="font-bold">{filter.stub ? "🎟 票根专享好物" : filter.category ? PRODUCT_CATEGORIES[filter.category as ProductCategory] : `“${filter.q}” 的搜索结果`}</Text>
              <Text className="text-[12px] text-muted" onClick={() => (setQ(""), setFilter({}))}>
                清除筛选
              </Text>
            </View>
            {d.filtered.length ? (
              <View className="mt-2 flex flex-wrap justify-between">
                {d.filtered.map((p) => (
                  <View key={p.id} className="mb-2.5 w-[48.5%]">
                    <ProductCard p={p} />
                  </View>
                ))}
              </View>
            ) : (
              <Empty title="没有找到相关商品" />
            )}
          </>
        ) : (
          <>
            <View className="mt-3 rounded-card bg-white p-3.5 shadow-card">
              <View className="mb-2.5 flex items-center justify-between">
                <Text className="font-bold">🎟 票根专享好物</Text>
                <Text className="text-[12px] text-muted" onClick={() => setFilter({ stub: "1" })}>
                  查看全部 ›
                </Text>
              </View>
              <ScrollView scrollX className="whitespace-nowrap" enhanced showScrollbar={false}>
                {d.stubProducts.map((p) => (
                  <View key={p.id} className="mr-2.5 inline-block w-[136px] align-top whitespace-normal">
                    <ProductCard p={p} />
                  </View>
                ))}
              </ScrollView>
            </View>
            <View className="mt-3 px-1 font-bold">石榴籽推荐</View>
            <View className="mt-2 flex flex-wrap justify-between">
              {d.hot.map((p) => (
                <View key={p.id} className="mb-2.5 w-[48.5%]">
                  <ProductCard p={p} />
                </View>
              ))}
            </View>
          </>
        )}

        {d.stubs === 0 && (
          <View className="mt-3 flex items-center gap-3 rounded-card bg-gradient-to-r from-brand-50 to-white p-3.5 shadow-card">
            <Mascot size={40} />
            <View className="flex-1">
              <View className="text-[14px] font-bold">绑定票根享更多福利</View>
              <View className="text-[11px] text-muted">购买赛事门票，解锁专属折扣、积分加倍等权益！</View>
            </View>
            <Button size="sm" variant="outline" onClick={() => go("/pages/events/index")}>
              去购票
            </Button>
          </View>
        )}
      </View>
    </View>
  );
}
