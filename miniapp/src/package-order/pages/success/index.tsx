import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go, replace } from "@/lib/nav";
import { Button, Card, ErrorView, Icon, Loading, Mascot } from "@/components/ui";
import type { OrderDetail } from "@/lib/types";
import { fmt, yuan } from "@shared/format";

export default function Success() {
  const { id } = useParams();
  const { data: d, loading, error, reload } = usePageData(() => api<OrderDetail>(`/orders/${id}`), { reloadOnShow: false });
  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { order: o, event: ev, holders, tickets, items } = d;
  const ticket = tickets.find((t) => t.status === "unused");
  const row = (k: string, v: React.ReactNode) => (
    <View className="flex justify-between py-1.5 text-[13px]">
      <Text className="text-muted">{k}</Text>
      <View className="ml-4 truncate text-right">{v}</View>
    </View>
  );
  return (
    <View className="pb-10">
      <View className="relative overflow-hidden bg-brand-gradient px-6 pt-6 pb-16 text-white">
        <View className="text-[30px] font-black italic">支付成功!</View>
        <View className="mt-1 w-[62%] text-[13px]">{o.kind === "event" ? "感谢支持石榴籽杯 · 一起热爱运动 ♥" : "感谢支持石榴籽好物 ♥"}</View>
        <Mascot size={100} mood="wink" className="absolute top-3 right-2" />
      </View>
      <View className="relative z-10 -mt-10 px-3">
        <Card className="p-5">
          <View className="flex flex-col items-center">
            <View className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-400">
              <Icon name="check" size={28} color="#fff" strokeWidth={3} />
            </View>
            <View className="mt-2 text-[20px] font-bold">支付成功</View>
            <View className="text-[12px] text-muted">{o.auditStatus === "pending" ? "报名资质审核中，结果将通过消息通知您" : o.kind === "event" ? "期待与你赛场相见！" : "商家将尽快处理"}</View>
          </View>
          <View className="mt-4 rounded-xl bg-gray-50 p-3.5">
            {row("订单编号", o.orderNo)}
            {row("支付金额", <Text className="font-bold text-brand-500">¥{yuan(o.payAmount)}</Text>)}
            {row("支付时间", fmt(o.paidAt, "YYYY-MM-DD HH:mm:ss"))}
            {holders.length > 0 && row("参赛人 / 购票人", holders.map((h) => h.name).join("、"))}
            {ev && row("赛事名称", ev.title)}
            {items.length > 0 && row("商品", items.map((i) => i.title).join("、"))}
          </View>
          {o.kind === "event" && (
            <View className="mt-3 flex items-center gap-3 rounded-xl bg-brand-50 p-3" onClick={() => go("/package-user/pages/coupons/index")}>
              <Icon name="gift" size={22} color="#fc2a74" />
              <View className="flex-1">
                <View className="text-[14px] font-semibold">
                  已为你发放 <Text className="text-brand-500">1</Text> 张票根福利券
                </View>
                <View className="text-[11px] text-muted">凭票根可享合作商家专属优惠</View>
              </View>
            </View>
          )}
          {ticket && (
            <Button size="lg" className="mt-4 w-full" onClick={() => replace(`/package-order/pages/ticket/index?code=${ticket.code}`)}>
              {o.kind === "mall" ? "查看自提码" : "查看电子票"}
            </Button>
          )}
          <Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => replace(`/package-order/pages/detail/index?id=${o.id}`)}>
            查看订单
          </Button>
          <View className="mt-3 text-center text-[13px] text-muted" onClick={() => go("/pages/index/index")}>
            返回首页
          </View>
        </Card>
      </View>
    </View>
  );
}
