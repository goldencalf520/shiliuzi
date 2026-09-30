import Taro, { useShareAppMessage } from "@tarojs/taro";
import { Image, Swiper, SwiperItem, Text, View } from "@tarojs/components";
import { useState } from "react";
import { api, assetUrl, getToken } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { requireLogin } from "@/lib/session";
import { run } from "@/lib/ui";
import { Badge, BottomBar, Button, Card, ErrorView, Icon, Img, Loading, Price, Stepper, cn } from "@/components/ui";
import type { Product } from "@/lib/types";
import { compactNum, yuan, yuanShort } from "@shared/format";
import { setCheckout } from "../../cart-store";

interface Data {
  product: Product;
  shop: { name: string; verified: boolean } | null;
  productCount: number;
}

export default function ProductPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = usePageData(async () => {
    const [d, sum, cart] = await Promise.all([
      api<Data>(`/products/${id}`),
      getToken() ? api<{ stubs: number }>("/me/summary", { silent401: true }).catch(() => null) : Promise.resolve(null),
      getToken() ? api<{ rows: { item: { qty: number } }[] }>("/cart", { silent401: true }).catch(() => null) : Promise.resolve(null),
    ]);
    return { ...d, stubs: sum?.stubs ?? 0, cartCount: cart?.rows.reduce((a, r) => a + r.item.qty, 0) ?? 0 };
  });
  const [size, setSize] = useState<string | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [qty, setQty] = useState(1);
  const [tab, setTab] = useState<"detail" | "review" | "after">("detail");
  useShareAppMessage(() => ({ title: data?.product.title ?? "石榴籽好物", path: `/package-mall/pages/product/index?id=${id}` }));
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { product: p, shop } = data;
  const s = size ?? p.specs.sizes[0] ?? "";
  const c = color ?? p.specs.colors[0] ?? "";
  const spec = [s, c].filter(Boolean).join(" / ");
  const real = p.images.filter((i) => !i.startsWith("emoji:"));
  const tags = [...new Set([...p.tags, ...(p.delivery.includes("pickup") ? ["可自提"] : []), ...(p.delivery.includes("express") ? ["可快递"] : [])])];
  const self = `/package-mall/pages/product/index?id=${id}`;
  return (
    <View className="px-3 pt-2">
      <View className="overflow-hidden rounded-card bg-white shadow-card">
        {real.length ? (
          <Swiper className="h-[340px]" indicatorDots={real.length > 1} circular>
            {real.map((src) => (
              <SwiperItem key={src}>
                <Image src={assetUrl(src)} mode="aspectFill" className="h-full w-full" />
              </SwiperItem>
            ))}
          </Swiper>
        ) : (
          <Img src={p.images[0]} className="h-[300px] w-full" />
        )}
      </View>
      <Card className="mt-3 p-4">
        <View className="text-[18px] leading-snug font-bold">{p.title}</View>
        <View className="mt-2 flex flex-wrap gap-1">
          {tags.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </View>
        <View className="mt-3 flex items-end gap-2">
          <Price cents={p.price} size="lg" />
          {p.originPrice && <Text className="pb-1 text-[13px] text-muted line-through">¥{yuan(p.originPrice)}</Text>}
          <Text className="ml-auto pb-1 text-[12px] text-muted">已售 {compactNum(p.sold)}</Text>
        </View>
        {p.stubDiscount > 0 && (
          <View className={cn("mt-3 flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px]", data.stubs > 0 ? "bg-brand-50 text-brand-600" : "bg-gray-50 text-gray-600")} onClick={() => go("/package-order/pages/ticket-list/index")}>
            <Icon name="ticket" size={16} color="#fc2a74" />
            <View className="flex-1">
              石榴籽票根可抵扣 <Text className="font-bold">{yuanShort(p.stubDiscount)}</Text> 元
              {data.stubs > 0 && <View className="text-[11px]">下单自动抵扣 · 已有 {data.stubs} 张票根</View>}
            </View>
            <Text className="text-[12px]">{data.stubs > 0 ? "查看" : "去购票"} ›</Text>
          </View>
        )}
      </Card>
      {shop && (
        <Card className="mt-3 flex items-center gap-3 p-3.5">
          <View className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-gradient text-[13px] font-bold text-white">{shop.name.slice(0, 2)}</View>
          <View className="min-w-0 flex-1">
            <View className="flex items-center gap-1.5 font-semibold">
              {shop.name} {shop.verified && <Badge>官方</Badge>}
            </View>
            <View className="text-[12px] text-muted">
              评分 {(p.rating / 10).toFixed(1)} · 商品 {data.productCount}
            </View>
          </View>
        </Card>
      )}
      <Card className="mt-3 p-4">
        <View className="flex justify-between">
          <Text className="font-bold">选择规格</Text>
          <Text className="text-[12px] text-muted">{spec || "默认"}</Text>
        </View>
        {p.specs.sizes.length > 0 && (
          <View className="mt-3 flex items-start gap-3">
            <Text className="w-10 pt-1.5 text-[13px] text-muted">尺码</Text>
            <View className="flex flex-1 flex-wrap gap-2">
              {p.specs.sizes.map((x) => (
                <Text key={x} className={cn("rounded-lg border border-solid px-3 py-1.5 text-[13px]", s === x ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")} onClick={() => setSize(x)}>
                  {x}
                </Text>
              ))}
            </View>
          </View>
        )}
        {p.specs.colors.length > 0 && (
          <View className="mt-3 flex items-start gap-3">
            <Text className="w-10 pt-1.5 text-[13px] text-muted">颜色</Text>
            <View className="flex flex-1 flex-wrap gap-2">
              {p.specs.colors.map((x) => (
                <Text key={x} className={cn("rounded-lg border border-solid px-3 py-1.5 text-[13px]", c === x ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")} onClick={() => setColor(x)}>
                  {x}
                </Text>
              ))}
            </View>
          </View>
        )}
        <View className="mt-3 flex items-center gap-3">
          <Text className="w-10 text-[13px] text-muted">数量</Text>
          <Stepper value={qty} onChange={setQty} min={1} max={Math.max(1, Math.min(99, p.stock))} />
          <Text className="ml-auto text-[12px] text-muted">库存 {p.stock} 件</Text>
        </View>
        <View className="mt-3 flex gap-4 border-0 border-t border-solid border-line pt-3 text-[13px]">
          <Text className="text-muted">配送</Text>
          {p.delivery.includes("pickup") && <Text>📦 到店自提</Text>}
          {p.delivery.includes("express") && <Text>🚚 快递配送</Text>}
        </View>
      </Card>
      <Card className="mt-3">
        <View className="flex border-0 border-b border-solid border-line text-center text-[14px]">
          {(
            [
              ["detail", "商品详情"],
              ["review", `用户评价 (${p.reviews})`],
              ["after", "售后说明"],
            ] as const
          ).map(([k, l]) => (
            <View key={k} className={cn("flex-1 py-3", tab === k ? "font-bold text-brand-500" : "text-gray-600")} onClick={() => setTab(k)}>
              {l}
            </View>
          ))}
        </View>
        <View className="p-4 text-[14px] leading-relaxed text-gray-700">
          {tab === "detail" && (
            <View>
              <Text style={{ whiteSpace: "pre-line" }}>{p.detail ?? p.subtitle ?? p.title}</Text>
              {real[0] && <Img src={real[0]} mode="widthFix" className="mt-3 w-full rounded-xl" />}
            </View>
          )}
          {tab === "review" && <View>⭐ 综合评分 {(p.rating / 10).toFixed(1)}，共 {p.reviews} 条评价，好评率 98%。</View>}
          {tab === "after" && (
            <View>
              <View>· 支持 7 天无理由退货（定制类商品除外）</View>
              <View>· 未发货订单可在订单详情中直接申请全额退款</View>
              <View>· 自提商品请在 30 天内到店领取</View>
            </View>
          )}
        </View>
      </Card>
      <BottomBar className="flex items-center gap-2 px-3">
        <View className="flex w-11 flex-col items-center text-[11px] text-gray-600" onClick={() => Taro.makePhoneCall({ phoneNumber: "4008888888" }).catch(() => {})}>
          <Icon name="headphones" size={20} /> 客服
        </View>
        <View className="relative flex w-11 flex-col items-center text-[11px] text-gray-600" onClick={() => go("/package-mall/pages/cart/index")}>
          <Icon name="shopping-cart" size={20} /> 购物车
          {data.cartCount > 0 && <Text className="absolute -top-1 right-0 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{data.cartCount}</Text>}
        </View>
        <Button
          variant="outline"
          className="h-11 flex-1"
          disabled={p.stock <= 0}
          onClick={async () => {
            if (!requireLogin(self)) return;
            const r = await run(() => api<{ count: number }>("/cart", { body: { productId: p.id, spec, qty } }), { success: "已加入购物车" });
            if (r) reload();
          }}
        >
          加入购物车
        </Button>
        <Button
          className="h-11 flex-1"
          disabled={p.stock <= 0}
          onClick={() => {
            if (!requireLogin(self)) return;
            setCheckout([{ productId: p.id, qty, spec }]);
            go("/package-mall/pages/checkout/index");
          }}
        >
          {p.stock <= 0 ? "已售罄" : "立即购买"}
        </Button>
      </BottomBar>
    </View>
  );
}
