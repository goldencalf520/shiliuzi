import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { Button, Card, Img, Loading, Mascot, Price } from "@/components/ui";
import type { Product } from "@/lib/types";
import { yuanShort } from "@shared/format";

export default function Perks() {
  const { data, loading } = usePageData(() => api<Product[]>("/merchant/products"));
  if (loading && !data) return <Loading />;
  const on = (data ?? []).filter((p) => p.stubDiscount > 0);
  const off = (data ?? []).filter((p) => p.stubDiscount === 0 && p.status === "on");
  return (
    <View className="px-3 pt-3 pb-8">
      <View className="relative overflow-hidden rounded-card bg-brand-gradient p-5 text-white">
        <View className="text-[20px] font-black">用票根拉新客</View>
        <View className="mt-1 w-[70%] text-[13px]">赛事观众持有电子票（票根）即可在你的店铺享受专属立减。观赛人群 = 精准客流。</View>
        <Mascot size={80} mood="cheer" className="absolute -right-1 -bottom-2" />
      </View>
      <Card className="mt-3 p-4 text-[13px] leading-relaxed text-gray-600">
        <View className="mb-1 font-bold text-ink">设置攻略</View>
        <View>1. 在「商品 - 编辑」中填写票根立减金额；</View>
        <View>2. 用户购买赛事票后自动获得票根与票根福利券；</View>
        <View>3. 下单时自动抵扣，到店自提用扫码核销交付。</View>
      </Card>
      <View className="mt-3 px-1 font-bold">已参与票根福利（{on.length}）</View>
      {on.map((p) => (
        <Card key={p.id} className="mt-2 flex items-center gap-3 p-3" onClick={() => go(`/package-merchant/pages/product-edit/index?id=${p.id}`)}>
          <Img src={p.images[0]} className="h-14 w-14 rounded-lg" />
          <View className="min-w-0 flex-1">
            <View className="truncate font-semibold">{p.title}</View>
            <View className="text-[12px]">
              <Price cents={p.price} size="sm" /> <Text className="ml-1 rounded bg-brand-50 px-1 text-brand-500">立减 ¥{yuanShort(p.stubDiscount)}</Text>
            </View>
          </View>
        </Card>
      ))}
      {off.length > 0 && <View className="mt-4 px-1 font-bold">可加入票根福利（{off.length}）</View>}
      {off.map((p) => (
        <Card key={p.id} className="mt-2 flex items-center gap-3 p-3">
          <Img src={p.images[0]} className="h-12 w-12 rounded-lg" />
          <Text className="min-w-0 flex-1 truncate text-[14px]">{p.title}</Text>
          <Button variant="outline" size="xs" onClick={() => go(`/package-merchant/pages/product-edit/index?id=${p.id}`)}>
            去设置
          </Button>
        </Card>
      ))}
    </View>
  );
}
