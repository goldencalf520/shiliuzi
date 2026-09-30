import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { run } from "@/lib/ui";
import { Badge, Button, Card, Empty, Img, Loading, Price, cn } from "@/components/ui";
import { MERCHANT_TABS, WorkbenchBar, loadOrg } from "@/components/workbench";
import type { Product } from "@/lib/types";
import { PRODUCT_CATEGORIES, type ProductCategory } from "@shared/constants";
import { yuanShort } from "@shared/format";

export default function MerchantProducts() {
  const { low } = useParams();
  const { data, loading, reload } = usePageData(async () => {
    await loadOrg("merchant");
    return api<Product[]>("/merchant/products");
  });
  if (loading && !data) return <Loading />;
  const list = (data ?? []).filter((p) => (low ? p.stock <= 20 : true));
  return (
    <View className="min-h-screen px-3 pt-3">
      <Button className="w-full" onClick={() => go("/package-merchant/pages/product-edit/index")}>
        + 发布新商品
      </Button>
      {list.length === 0 && <Empty title="暂无商品" />}
      {list.map((p) => (
        <Card key={p.id} className="mt-2.5 flex gap-3 p-3">
          <Img src={p.images[0]} className="h-20 w-20 shrink-0 rounded-xl" />
          <View className="min-w-0 flex-1">
            <View className="flex items-start gap-1.5">
              <Text className="flex-1 truncate font-semibold">{p.title}</Text>
              <Badge tone={p.status === "on" ? "green" : "gray"}>{p.status === "on" ? "在售" : "已下架"}</Badge>
            </View>
            <View className="text-[12px] text-muted">
              {PRODUCT_CATEGORIES[p.category as ProductCategory]} · ID {p.id}
            </View>
            <View className="mt-1 flex items-center gap-2">
              <Price cents={p.price} size="sm" />
              {p.stubDiscount > 0 && <Badge>票根立减 ¥{yuanShort(p.stubDiscount)}</Badge>}
            </View>
            <View className={cn("text-[12px]", p.stock <= 20 ? "text-brand-500" : "text-muted")}>
              库存 {p.stock} · 已售 {p.sold}
            </View>
            <View className="mt-2 flex justify-end gap-2">
              <Button variant="ghost" size="xs" onClick={() => go(`/package-merchant/pages/product-edit/index?id=${p.id}`)}>
                编辑
              </Button>
              <Button
                variant={p.status === "on" ? "danger" : "outline"}
                size="xs"
                onClick={async () => (await run(() => api(`/merchant/products/${p.id}`, { method: "PATCH", body: { status: p.status === "on" ? "off" : "on" } }), { success: p.status === "on" ? "已下架" : "已上架" })) && reload()}
              >
                {p.status === "on" ? "下架" : "上架"}
              </Button>
            </View>
          </View>
        </Card>
      ))}
      <WorkbenchBar items={MERCHANT_TABS} active="products" />
    </View>
  );
}
