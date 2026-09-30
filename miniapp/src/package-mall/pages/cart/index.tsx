import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { confirm, toast } from "@/lib/ui";
import { BottomBar, Button, Card, Empty, Icon, Img, Loading, Price, Stepper, cn } from "@/components/ui";
import type { Product } from "@/lib/types";
import { setCheckout } from "../../cart-store";

interface Cart {
  rows: { item: { id: number; productId: number; spec: string; qty: number; checked: boolean }; product: Product }[];
  shops: { id: number; name: string; verified: boolean }[];
}

export default function CartPage() {
  const { data, loading, setData } = usePageData(() => api<Cart>("/cart"));
  if (loading && !data) return <Loading />;
  if (!data || data.rows.length === 0) return <Empty title="购物车空空如也" desc="去石榴籽商城挑选心仪好物吧" action={<Button onClick={() => go("/pages/mall/index")}>去逛逛</Button>} />;
  const rows = data.rows;
  const checked = rows.filter((r) => r.item.checked && r.product.status === "on");
  const total = checked.reduce((a, r) => a + r.product.price * r.item.qty, 0);
  const allChecked = rows.every((r) => r.item.checked);
  const patch = (itemId: number, body: { qty?: number; checked?: boolean }) => {
    setData({ ...data, rows: rows.map((r) => (r.item.id === itemId ? { ...r, item: { ...r.item, ...body } } : r)) });
    api(`/cart/${itemId}`, { method: "PATCH", body }).catch((e) => toast(e.message, "error"));
  };
  return (
    <View className="px-3 pt-2">
      {data.shops.map((shop) => {
        const list = rows.filter((r) => r.product.orgId === shop.id);
        if (!list.length) return null;
        return (
          <Card key={shop.id} className="mb-3 p-4">
            <View className="mb-2 font-semibold">🏪 {shop.name}</View>
            {list.map(({ item, product: p }) => (
              <View key={item.id} className="flex items-center gap-3 py-2.5">
                <View className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-solid", item.checked ? "border-brand-500 bg-brand-500" : "border-gray-300")} onClick={() => patch(item.id, { checked: !item.checked })}>
                  {item.checked && <Icon name="check" size={12} color="#fff" strokeWidth={3} />}
                </View>
                <View onClick={() => go(`/package-mall/pages/product/index?id=${p.id}`)}>
                  <Img src={p.images[0]} className="h-20 w-20 rounded-xl" />
                </View>
                <View className="min-w-0 flex-1">
                  <View className="line-clamp-2 text-[14px]">{p.title}</View>
                  {item.spec && <Text className="mt-1 inline-block rounded bg-gray-100 px-1.5 text-[11px] text-muted">{item.spec}</Text>}
                  <View className="mt-1.5 flex items-center justify-between">
                    <Price cents={p.price} size="sm" />
                    <Stepper value={item.qty} onChange={(v) => patch(item.id, { qty: v })} min={1} max={Math.max(1, Math.min(99, p.stock))} />
                  </View>
                </View>
                <View
                  className="self-start"
                  onClick={async () => {
                    if (!(await confirm("确定删除该商品吗？"))) return;
                    await api(`/cart/${item.id}`, { method: "DELETE" });
                    setData({ ...data, rows: rows.filter((r) => r.item.id !== item.id) });
                  }}
                >
                  <Icon name="trash-2" size={16} color="#d1d5db" />
                </View>
              </View>
            ))}
          </Card>
        );
      })}
      <BottomBar className="flex items-center gap-3">
        <View
          className="flex items-center gap-1.5 text-[14px]"
          onClick={() => {
            const v = !allChecked;
            setData({ ...data, rows: rows.map((r) => ({ ...r, item: { ...r.item, checked: v } })) });
            api("/cart", { method: "PATCH", body: { checked: v } });
          }}
        >
          <View className={cn("flex h-5 w-5 items-center justify-center rounded-full border-2 border-solid", allChecked ? "border-brand-500 bg-brand-500" : "border-gray-300")}>{allChecked && <Icon name="check" size={12} color="#fff" strokeWidth={3} />}</View>
          全选
        </View>
        <View className="ml-auto text-right">
          <View className="text-[13px]">
            合计：<Price cents={total} />
          </View>
          <View className="text-[10px] text-muted">票根立减在结算时计算</View>
        </View>
        <Button
          size="lg"
          className="w-28"
          disabled={!checked.length}
          onClick={() => {
            if (new Set(checked.map((r) => r.product.orgId)).size > 1) return toast("暂不支持跨店铺合并结算，请分店铺下单");
            setCheckout(checked.map((r) => ({ productId: r.product.id, qty: r.item.qty, spec: r.item.spec, cartItemId: r.item.id })));
            go("/package-mall/pages/checkout/index");
          }}
        >
          结算({checked.length})
        </Button>
      </BottomBar>
    </View>
  );
}
