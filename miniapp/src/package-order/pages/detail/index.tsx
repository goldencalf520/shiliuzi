import Taro from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useNow, useParams, usePageData } from "@/lib/hooks";
import { go, replace } from "@/lib/nav";
import { payConfig, payOrder } from "@/lib/pay";
import { confirm, prompt, run, toast } from "@/lib/ui";
import { Badge, BottomBar, Button, Card, ErrorView, Icon, Img, Loading, Mascot, Price, Sheet, cn } from "@/components/ui";
import type { OrderDetail } from "@/lib/types";
import { AUDIT_STATUS, DELIVERY, ORDER_STATUS, TICKET_STATUS, type AuditStatus, type Delivery, type OrderStatus, type TicketStatus } from "@shared/constants";
import { describeRefund } from "@shared/event";
import { fmt, maskName, maskPhone, yuan } from "@shared/format";

export default function OrderDetailPage() {
  const { id, pay } = useParams();
  const { data: d, loading, error, reload } = usePageData(() => api<OrderDetail>(`/orders/${id}`));
  const [sheet, setSheet] = useState(false);
  const [paying, setPaying] = useState(false);
  const [mock, setMock] = useState(true);
  const now = useNow(d?.order.status === "pending");
  useEffect(() => {
    payConfig().then((c) => setMock(!(c.wechatPay && process.env.TARO_ENV === "weapp")));
  }, []);
  useEffect(() => {
    if (pay === "1" && d?.order.status === "pending") setSheet(true);
  }, [pay, d?.order.status]);

  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { order: o, event: ev, ticketType: tt, holders, tickets, items, org } = d;
  const status = o.status as OrderStatus;
  const pending = status === "pending";
  const left = o.expireAt ? Math.max(0, new Date(o.expireAt).getTime() - now) : 0;

  const doPay = async () => {
    setPaying(true);
    try {
      const ok = await payOrder(o.id);
      if (ok) replace(`/package-order/pages/success/index?id=${o.id}`);
      else {
        toast("支付结果确认中，请稍后刷新");
        reload();
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "支付失败", "error");
    } finally {
      setPaying(false);
      setSheet(false);
    }
  };

  const hero = pending
    ? { bg: "from-amber-400 to-orange-400", title: "待支付", sub: `请在 ${String(Math.floor(left / 60000)).padStart(2, "0")}:${String(Math.floor((left % 60000) / 1000)).padStart(2, "0")} 内完成支付，超时自动取消` }
    : status === "paid" && o.kind === "event"
      ? o.auditStatus === "pending"
        ? { bg: "from-sky-400 to-blue-500", title: "报名审核中", sub: "报名名额已锁定，主办方将尽快完成资质审核" }
        : { bg: "from-emerald-400 to-green-500", title: o.auditStatus === "approved" ? "报名成功" : "支付成功", sub: "电子票已生成，请按时参赛/入场" }
      : status === "cancelled"
        ? { bg: "from-gray-400 to-gray-500", title: "已取消", sub: "订单已取消，名额与优惠券已释放" }
        : status === "refunding"
          ? { bg: "from-violet-400 to-purple-500", title: "退款处理中", sub: `预计退款 ¥${yuan(o.refundAmount)}` }
          : status === "refunded"
            ? { bg: "from-gray-400 to-slate-500", title: "已退款", sub: `已退款 ¥${yuan(o.refundAmount)}，原路退回` }
            : { bg: "from-emerald-400 to-green-500", title: ORDER_STATUS[status], sub: o.kind === "mall" ? (o.delivery === "pickup" ? "请凭自提码到店领取" : "商品正在路上") : "感谢参与" };

  const row = (k: string, v: React.ReactNode) => (
    <View className="flex items-center justify-between py-1.5 text-[13px]">
      <Text className="text-muted">{k}</Text>
      <View className="text-right font-medium">{v}</View>
    </View>
  );
  return (
    <View className="px-3 pt-2">
      <View className={cn("relative overflow-hidden rounded-card bg-gradient-to-r p-4 text-white", hero.bg)}>
        <View className="text-[12px]">订单状态</View>
        <View className="mt-0.5 text-[24px] font-bold">{hero.title}</View>
        <View className="mt-1 w-[70%] text-[12px]">{hero.sub}</View>
        <Mascot size={88} mood={status === "cancelled" || status === "refunded" ? "sad" : "happy"} className="absolute -right-2 -bottom-3" />
      </View>

      {ev && (
        <Card className="mt-3 flex gap-3 p-3" onClick={() => go(`/package-event/pages/detail/index?id=${ev.id}`)}>
          <Img src={ev.cover} className="h-16 w-16 shrink-0 rounded-xl" />
          <View className="min-w-0 flex-1">
            <View className="truncate font-bold">{ev.title}</View>
            <View className="mt-1 text-[12px] text-muted">{fmt(ev.startAt, "YYYY.MM.DD HH:mm")} 开始</View>
            <View className="truncate text-[12px] text-muted">
              {ev.city?.replace("市", "")} · {ev.venue}
            </View>
          </View>
        </Card>
      )}

      <Card className="mt-3 p-4">
        <View className="mb-1 font-bold">订单信息</View>
        {row(
          "订单号",
          <Text
            onClick={() => {
              Taro.setClipboardData({ data: o.orderNo });
            }}
          >
            {o.orderNo} 📋
          </Text>,
        )}
        {tt && row("票种名称", tt.name)}
        {o.teamName && row("团队名称", o.teamName)}
        {row("购买数量", o.quantity)}
        {row("订单总额", `¥${yuan(o.amount)}`)}
        {o.discount > 0 && row("优惠", <Text className="text-brand-500">-¥{yuan(o.discount)}</Text>)}
        {row(pending ? "应付金额" : "实付金额", <Price cents={o.payAmount} size="sm" />)}
        {row("创建时间", fmt(o.createdAt, "YYYY-MM-DD HH:mm:ss"))}
        {o.paidAt && row("支付时间", fmt(o.paidAt, "YYYY-MM-DD HH:mm:ss"))}
        {o.kind === "event" && o.auditStatus !== "none" && row("资质审核", <Badge tone={o.auditStatus === "approved" ? "green" : o.auditStatus === "rejected" ? "gray" : "orange"}>{AUDIT_STATUS[o.auditStatus as AuditStatus]}</Badge>)}
        {o.auditReason && row("驳回原因", o.auditReason)}
      </Card>

      {holders.length > 0 && (
        <Card className="mt-3 p-4">
          <View className="mb-1 font-bold">参赛人信息（{holders.length}人）</View>
          {holders.map((h) => (
            <View key={h.id} className="flex items-center gap-3 border-0 border-b border-solid border-line py-2.5">
              <Text className="text-[20px]">{h.gender === "female" ? "👧" : "👦"}</Text>
              <View className="flex-1">
                <View className="flex items-center gap-1.5 text-[14px] font-semibold">
                  {maskName(h.name)} {h.isCaptain && <Badge tone="blue">队长</Badge>}
                </View>
                <View className="text-[12px] text-muted">证件号 {h.idNoMasked ?? "—"}</View>
              </View>
              <Text className="text-[12px] text-muted">{h.age != null && `${h.age}岁`}</Text>
            </View>
          ))}
        </Card>
      )}

      {items.length > 0 && (
        <Card className="mt-3 p-4">
          <View className="mb-1 font-bold">🏪 {org?.name}</View>
          {items.map((it) => (
            <View key={it.id} className="flex gap-3 py-2" onClick={() => go(`/package-mall/pages/product/index?id=${it.productId}`)}>
              <Img src={it.image} className="h-16 w-16 rounded-xl" />
              <View className="min-w-0 flex-1">
                <View className="truncate text-[14px]">{it.title}</View>
                {it.spec && <View className="text-[12px] text-muted">规格：{it.spec}</View>}
                <View className="mt-1 flex justify-between text-[13px]">
                  <Text>¥{yuan(it.price)}</Text>
                  <Text className="text-muted">×{it.qty}</Text>
                </View>
              </View>
            </View>
          ))}
          <View className="mt-2 rounded-xl bg-gray-50 p-3 text-[13px]">
            <View className="font-semibold">{DELIVERY[(o.delivery ?? "express") as Delivery]}</View>
            {o.address ? (
              <View className="text-muted">
                {o.address.name} {maskPhone(o.address.phone)} {o.address.region}
                {o.address.detail}
              </View>
            ) : (
              <View className="text-muted">{org?.address}</View>
            )}
            {o.trackingNo && <View className="mt-1">运单号：{o.trackingNo}</View>}
          </View>
        </Card>
      )}

      {tickets.length > 0 && (
        <Card className="mt-3 p-4">
          <View className="mb-2 font-bold">{o.kind === "mall" ? "自提凭证" : "电子票"}</View>
          {tickets.map((t, i) => (
            <View key={t.id} className="mb-2 flex items-center gap-3 rounded-xl bg-brand-50 p-3" onClick={() => go(`/package-order/pages/ticket/index?code=${t.code}`)}>
              <View className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-gradient font-bold text-white">{i + 1}</View>
              <View className="min-w-0 flex-1">
                <View className="text-[14px] font-semibold">
                  {o.kind === "mall" ? "自提码" : `电子票 ${i + 1}`} · {maskName(t.holderName)}
                </View>
                <View className="truncate text-[12px] text-muted">票码：{t.code}</View>
              </View>
              <Badge tone={t.status === "unused" ? "green" : "gray"}>{TICKET_STATUS[t.status as TicketStatus]}</Badge>
            </View>
          ))}
        </Card>
      )}

      {tt && (
        <Card className="mt-3 p-4">
          <View className="mb-1 font-bold">🛡 退款规则</View>
          {describeRefund(tt.refundRule).map((l) => (
            <View key={l} className="text-[12px] text-gray-600">
              · {l}
            </View>
          ))}
        </Card>
      )}

      <View className="mt-3 flex gap-2">
        {status === "paid" && (
          <Button
            variant="ghost"
            className="flex-1"
            onClick={async () => {
              const reason = await prompt("申请退款", "请填写退款原因（选填）");
              if (reason === null) return;
              const r = await run(() => api<{ amount: number }>(`/orders/${o.id}/refund`, { body: { reason } }), { loading: "提交中" });
              if (r) {
                toast(`已申请，预计退 ¥${yuan(r.amount)}`, "success");
                reload();
              }
            }}
          >
            申请退款
          </Button>
        )}
        {status === "shipped" && (
          <Button
            className="flex-1"
            onClick={async () => {
              if (!(await confirm("确认已收到商品？"))) return;
              if (await run(() => api(`/orders/${o.id}/confirm`, { body: {} }), { success: "已确认收货" })) reload();
            }}
          >
            确认收货
          </Button>
        )}
        {tickets.some((t) => t.status === "unused") && (
          <Button className="flex-1" onClick={() => go(`/package-order/pages/ticket/index?code=${tickets.find((t) => t.status === "unused")!.code}`)}>
            {o.kind === "mall" ? "查看自提码" : "查看电子票"}
          </Button>
        )}
      </View>

      {pending && (
        <BottomBar className="flex gap-3">
          <Button
            variant="outline"
            size="lg"
            className="w-32"
            onClick={async () => {
              if (!(await confirm("确定取消该订单吗？"))) return;
              if (await run(() => api(`/orders/${o.id}/cancel`, { body: {} }), { success: "订单已取消" })) reload();
            }}
          >
            取消订单
          </Button>
          <Button size="lg" className="flex-1" loading={paying} onClick={() => (mock ? setSheet(true) : doPay())}>
            去支付 ¥{yuan(o.payAmount)}
          </Button>
        </BottomBar>
      )}

      <Sheet open={sheet} onClose={() => !paying && setSheet(false)} title="微信支付">
        <View className="pb-6 text-center">
          <View className="text-[13px] text-muted">{org?.name ?? "石榴籽"}</View>
          <View className="mt-2 text-[34px] font-bold">¥{yuan(o.payAmount)}</View>
          <View className="mt-5 flex items-center gap-3 rounded-xl bg-gray-50 p-3 text-left">
            <View className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#07c160] text-white">✓</View>
            <View className="flex-1">
              <View className="text-[14px] font-semibold">微信支付</View>
              <View className="text-[12px] text-muted">演示环境 · 模拟支付，不会产生真实扣款</View>
            </View>
            <Icon name="circle-check" size={20} color="#07c160" />
          </View>
          <Button variant="wechat" size="lg" className="mt-6 w-full" loading={paying} onClick={doPay}>
            确认支付
          </Button>
        </View>
      </Sheet>
    </View>
  );
}
