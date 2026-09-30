import Taro, { useDidShow } from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go, replace } from "@/lib/nav";
import { refreshMe } from "@/lib/session";
import { run } from "@/lib/ui";
import { BottomBar, Button, Card, Checkbox, ErrorView, Icon, Img, Loading, Price, Sheet, Switch, TextField, cn } from "@/components/ui";
import type { Address, Coupon, Product } from "@/lib/types";
import { yuan } from "@shared/format";
import { getCheckout } from "../../cart-store";

export default function Checkout() {
  const lines = getCheckout();
  const { data, loading, error, reload } = usePageData(async () => {
    const [prods, addresses, coupons, sum, me] = await Promise.all([
      Promise.all(lines.map((l) => api<{ product: Product; shop: { name: string; verified: boolean; address?: string | null } | null }>(`/products/${l.productId}`))),
      api<Address[]>("/addresses"),
      api<Coupon[]>("/coupons?usable=1&scope=mall"),
      api<{ stubs: number }>("/me/summary"),
      refreshMe(),
    ]);
    return { prods, addresses, coupons, stubs: sum.stubs, points: me?.points ?? 0 };
  });
  const [addressId, setAddressId] = useState<number | null>(null);
  useDidShow(() => {
    const picked = Taro.getStorageSync("checkout:addressId");
    if (picked) {
      Taro.removeStorageSync("checkout:addressId");
      setAddressId(picked);
      reload();
    }
  });
  const [delivery, setDelivery] = useState<"express" | "pickup" | null>(null);
  const [couponId, setCouponId] = useState<number | null | undefined>(undefined);
  const [usePoints, setUsePoints] = useState(false);
  const [remark, setRemark] = useState("");
  const [agree, setAgree] = useState(true);
  const [couponOpen, setCouponOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!lines.length) return <ErrorView message="没有待结算的商品" />;
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const items = lines.map((l, i) => ({ ...l, p: data.prods[i].product }));
  const shop = data.prods[0]?.shop;
  const canPickup = items.every((x) => x.p.delivery.includes("pickup"));
  const canExpress = items.every((x) => x.p.delivery.includes("express"));
  const dv = delivery ?? (canExpress ? "express" : "pickup");
  const address = data.addresses.find((a) => a.id === addressId) ?? data.addresses[0];
  const amount = items.reduce((a, x) => a + x.p.price * x.qty, 0);
  const stubOff = data.stubs > 0 ? items.reduce((a, x) => a + x.p.stubDiscount * x.qty, 0) : 0;
  const after = amount - stubOff;
  const usable = data.coupons.filter((c) => c.minSpend <= after).sort((a, b) => b.amount - a.amount);
  const cid = couponId === undefined ? (usable[0]?.id ?? null) : couponId;
  const coupon = usable.find((c) => c.id === cid);
  const couponOff = coupon ? Math.min(coupon.amount, after) : 0;
  const pointsOff = usePoints ? Math.min(data.points, Math.floor(after * 0.2), Math.max(0, after - couponOff)) : 0;
  const pay = Math.max(0, amount - stubOff - couponOff - pointsOff);

  return (
    <View className="px-3 pt-2">
      <View className="flex gap-2">
        {(
          [
            ["express", "快递配送", canExpress],
            ["pickup", "到店自提", canPickup],
          ] as const
        ).map(([k, l, ok]) => (
          <View key={k} className={cn("flex h-10 flex-1 items-center justify-center rounded-xl border border-solid text-[14px]", dv === k ? "border-brand-400 bg-brand-50 font-semibold text-brand-600" : "border-gray-200 bg-white", !ok && "opacity-40")} onClick={() => ok && setDelivery(k)}>
            {l}
          </View>
        ))}
      </View>
      {dv === "express" ? (
        <Card className="mt-3 flex items-center gap-3 p-4" onClick={() => go("/package-user/pages/addresses/index?select=1")}>
          <Icon name="map-pin" size={22} color="#fc2a74" />
          {address ? (
            <View className="min-w-0 flex-1">
              <View className="font-semibold">
                {address.name} <Text className="ml-2 font-normal">{address.phone}</Text>
              </View>
              <View className="mt-0.5 text-[13px] text-gray-600">
                {address.region} {address.detail}
              </View>
            </View>
          ) : (
            <Text className="flex-1 text-[14px] text-brand-500">请添加收货地址</Text>
          )}
          <Text className="text-[12px] text-brand-500">修改 ›</Text>
        </Card>
      ) : (
        <Card className="mt-3 p-4">
          <View className="font-semibold">📦 自提门店：{shop?.name}</View>
          <View className="mt-1 text-[12px] text-brand-500">支付后生成自提码，凭码到店核销领取</View>
        </Card>
      )}
      <Card className="mt-3 p-4">
        <View className="mb-2 font-semibold">🏪 {shop?.name}</View>
        {items.map((x) => (
          <View key={x.productId + x.spec} className="flex gap-3 py-2">
            <Img src={x.p.images[0]} className="h-20 w-20 rounded-xl" />
            <View className="min-w-0 flex-1">
              <View className="line-clamp-2 text-[14px]">{x.p.title}</View>
              {x.spec && <Text className="mt-1 inline-block rounded bg-gray-100 px-1.5 text-[11px] text-muted">规格：{x.spec}</Text>}
              <View className="mt-1 flex items-center justify-between">
                <Price cents={x.p.price} size="sm" />
                <Text className="text-[13px] text-muted">×{x.qty}</Text>
              </View>
            </View>
          </View>
        ))}
      </Card>
      <Card className="mt-3 px-4">
        {stubOff > 0 && (
          <View className="flex border-0 border-b border-solid border-line py-3.5 text-[14px]">
            🎟 票根立减<Text className="ml-auto text-brand-500">-¥{yuan(stubOff)}</Text>
          </View>
        )}
        <View className="flex items-center border-0 border-b border-solid border-line py-3.5 text-[14px]" onClick={() => setCouponOpen(true)}>
          🎫 优惠券
          <Text className="ml-auto text-[13px] text-muted">{coupon ? <Text className="text-brand-500">-¥{yuan(couponOff)}</Text> : usable.length ? `${usable.length} 张可用` : "暂无可用"} ›</Text>
        </View>
        <View className="flex items-center border-0 border-b border-solid border-line py-3 text-[14px]">
          🪙 积分抵扣
          <Text className="mr-3 ml-auto text-[12px] text-muted">
            可用 {data.points}
            {usePoints && <Text className="ml-1 text-brand-500">-¥{yuan(pointsOff)}</Text>}
          </Text>
          <Switch checked={usePoints} onChange={setUsePoints} disabled={data.points <= 0} />
        </View>
        <View className="flex items-center gap-3 py-2 text-[14px]">
          📝 备注
          <View className="flex-1">
            <TextField value={remark} onChange={setRemark} maxLength={100} placeholder="选填，给商家留言" className="border-0 text-right" />
          </View>
        </View>
      </Card>
      <Checkbox checked={agree} onChange={setAgree} className="mt-3 px-1">
        <Text className="text-[12px] text-muted">
          我已阅读并同意<Text className="text-brand-500">《平台购物须知》《商品销售服务协议》</Text>
        </Text>
      </Checkbox>
      <BottomBar className="flex items-center gap-3">
        <View className="flex-1 text-right">
          <View className="text-[13px]">
            合计：<Price cents={pay} size="lg" />
          </View>
          <View className="text-[10px] text-muted">共减 ¥{yuan(stubOff + couponOff + pointsOff)}</View>
        </View>
        <Button
          size="lg"
          className="w-32"
          loading={busy}
          disabled={!agree || (dv === "express" && !address)}
          onClick={async () => {
            setBusy(true);
            const o = await run(() =>
              api<{ id: number }>("/orders/mall", {
                body: { items: lines, delivery: dv, addressId: dv === "express" ? address?.id : undefined, couponId: cid ?? undefined, usePoints, remark },
              }),
            );
            setBusy(false);
            if (o) {
              Taro.removeStorageSync("checkout:lines");
              replace(`/package-order/pages/detail/index?id=${o.id}&pay=1`);
            }
          }}
        >
          立即支付
        </Button>
      </BottomBar>
      <Sheet open={couponOpen} onClose={() => setCouponOpen(false)} title="选择优惠券">
        <View className="pb-4">
          <View className={cn("mb-2 rounded-xl border border-solid p-3 text-[14px]", cid === null ? "border-brand-400 bg-brand-50" : "border-gray-200")} onClick={() => (setCouponId(null), setCouponOpen(false))}>
            不使用优惠券
          </View>
          {data.coupons.map((c) => {
            const ok = c.minSpend <= after;
            return (
              <View key={c.id} className={cn("mb-2 flex items-center gap-3 rounded-xl border border-solid p-3", cid === c.id ? "border-brand-400 bg-brand-50" : "border-gray-200", !ok && "opacity-50")} onClick={() => ok && (setCouponId(c.id), setCouponOpen(false))}>
                <Text className="w-14 text-center text-[20px] font-bold text-brand-500">¥{yuan(c.amount, 0)}</Text>
                <View className="flex-1">
                  <View className="font-semibold">{c.title}</View>
                  <View className="text-[12px] text-muted">满{yuan(c.minSpend, 0)}可用</View>
                </View>
              </View>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}
