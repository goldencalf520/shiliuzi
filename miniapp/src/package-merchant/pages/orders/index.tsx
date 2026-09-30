import { Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { confirm, prompt, run } from "@/lib/ui";
import { Badge, Button, Card, Empty, Img, Loading, Price, Tabs } from "@/components/ui";
import { MERCHANT_TABS, WorkbenchBar, loadOrg } from "@/components/workbench";
import type { Order, OrderItem } from "@/lib/types";
import { DELIVERY, ORDER_STATUS, type Delivery, type OrderStatus } from "@shared/constants";
import { fmt, maskPhone } from "@shared/format";

type Row = { order: Order; buyer: { nickname: string; phone: string }; items: OrderItem[] };

export default function MerchantOrders() {
  const params = useParams();
  const [status, setStatus] = useState(params.status ?? "all");
  const { data, loading, reload } = usePageData(async () => {
    await loadOrg("merchant");
    return api<Row[]>(`/merchant/orders${status !== "all" ? `?status=${status}` : ""}`);
  });
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);
  return (
    <View className="min-h-screen">
      <View className="sticky top-0 z-20 bg-white px-2">
        <Tabs
          value={status}
          onChange={setStatus}
          items={[
            { value: "all", label: "全部" },
            { value: "paid", label: "待处理" },
            { value: "toship", label: "待发货" },
            { value: "pickup", label: "待自提" },
            { value: "refunding", label: "售后" },
            { value: "completed", label: "已完成" },
          ]}
        />
      </View>
      <View className="px-3 pt-3">
        {loading && !data ? (
          <Loading />
        ) : !data?.length ? (
          <Empty title="暂无订单" />
        ) : (
          data.map(({ order: o, buyer, items }) => (
            <Card key={o.id} className="mb-2.5 p-3.5">
              <View className="flex items-center gap-2 text-[12px]">
                <Text className="text-muted">{o.orderNo}</Text>
                <Badge tone="blue">{DELIVERY[(o.delivery ?? "express") as Delivery]}</Badge>
                <Badge tone={o.status === "paid" ? "orange" : o.status === "refunding" ? "purple" : "gray"} className="ml-auto">
                  {ORDER_STATUS[o.status as OrderStatus]}
                </Badge>
              </View>
              {items.map((it) => (
                <View key={it.id} className="mt-2 flex gap-3">
                  <Img src={it.image} className="h-14 w-14 rounded-lg" />
                  <View className="min-w-0 flex-1 text-[13px]">
                    <View className="truncate">{it.title}</View>
                    <View className="text-[12px] text-muted">
                      {it.spec} × {it.qty}
                    </View>
                  </View>
                </View>
              ))}
              <View className="mt-2 text-[12px] text-muted">
                买家：{buyer.nickname} {maskPhone(buyer.phone)} · {fmt(o.createdAt, "MM-DD HH:mm")}
              </View>
              {o.address && (
                <View className="text-[12px] text-muted">
                  收货：{o.address.name} {o.address.region}
                  {o.address.detail}
                </View>
              )}
              {o.trackingNo && <View className="text-[12px] text-muted">运单号：{o.trackingNo}</View>}
              <View className="mt-2 flex items-center justify-between border-0 border-t border-solid border-line pt-2">
                <Text className="text-[13px]">
                  实收 <Price cents={o.payAmount} size="sm" />
                </Text>
                {o.status === "paid" && o.delivery === "express" && (
                  <Button
                    size="xs"
                    onClick={async () => {
                      const no = await prompt("请输入快递单号", "如：SF1234567890");
                      if (no === null) return;
                      if (await run(() => api(`/merchant/orders/${o.id}/ship`, { body: { trackingNo: no || `SF${Date.now()}` } }), { success: "已发货" })) reload();
                    }}
                  >
                    发货
                  </Button>
                )}
                {o.status === "paid" && o.delivery === "pickup" && (
                  <Button variant="outline" size="xs" onClick={() => go("/package-merchant/pages/verify/index")}>
                    去核销
                  </Button>
                )}
                {o.status === "refunding" && (
                  <View className="flex gap-2">
                    <Button variant="ghost" size="xs" onClick={async () => (await confirm("拒绝该退款申请？")) && (await run(() => api(`/merchant/orders/${o.id}/refund`, { body: { action: "reject" } }), { success: "已拒绝" })) && reload()}>
                      拒绝
                    </Button>
                    <Button size="xs" onClick={async () => (await confirm("同意退款？")) && (await run(() => api(`/merchant/orders/${o.id}/refund`, { body: { action: "approve" } }), { success: "已退款" })) && reload()}>
                      同意退款
                    </Button>
                  </View>
                )}
              </View>
            </Card>
          ))
        )}
      </View>
      <WorkbenchBar items={MERCHANT_TABS} active="orders" />
    </View>
  );
}
