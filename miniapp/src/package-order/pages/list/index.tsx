import { Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { toQuery } from "@/lib/qs";
import { Badge, Empty, Img, Loading, Price, Tabs, cn } from "@/components/ui";
import type { EventRow, Order, OrderItem, TicketTypeRow } from "@/lib/types";
import { ORDER_STATUS, type OrderStatus } from "@shared/constants";
import { fmt } from "@shared/format";

const TONE: Record<string, "orange" | "green" | "gray" | "purple" | "blue"> = { pending: "orange", paid: "green", shipped: "blue", completed: "gray", cancelled: "gray", refunding: "purple", refunded: "gray" };
type Row = { order: Order; items: OrderItem[]; event: EventRow | null; ticketType: TicketTypeRow | null };

export default function OrderList() {
  const params = useParams();
  const [kind, setKind] = useState<string>(params.kind ?? "all");
  const [status, setStatus] = useState<string>(params.status ?? "");
  const { data, loading, reload } = usePageData(() => api<Row[]>(`/orders?${toQuery({ kind: kind === "all" ? "" : kind, status })}`));
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [kind, status]);
  return (
    <View className="min-h-screen">
      <View className="sticky top-0 z-20 bg-white px-2">
        <Tabs
          value={kind}
          onChange={setKind}
          items={[
            { value: "all", label: "全部" },
            { value: "event", label: "赛事订单" },
            { value: "mall", label: "商城订单" },
          ]}
        />
        <View className="flex gap-2 overflow-x-auto pb-2">
          {[
            ["", "全部状态"],
            ["pending", "待支付"],
            ["paid", "已支付"],
            ["shipped", "待收货"],
            ["refund", "退款售后"],
          ].map(([s, l]) => (
            <Text key={s} className={cn("shrink-0 rounded-full px-3 py-1 text-[12px]", status === s ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600")} onClick={() => setStatus(s)}>
              {l}
            </Text>
          ))}
        </View>
      </View>
      <View className="px-3 pt-3">
        {loading && !data ? (
          <Loading />
        ) : !data?.length ? (
          <Empty title="暂无订单" desc="去发现精彩赛事和好物吧" />
        ) : (
          data.map(({ order: o, items, event: ev, ticketType: tt }) => (
            <View key={o.id} className="mb-3 rounded-card bg-white p-3.5 shadow-card" onClick={() => go(`/package-order/pages/detail/index?id=${o.id}`)}>
              <View className="flex items-center justify-between text-[12px]">
                <Text className="text-muted">
                  {o.kind === "event" ? "赛事订单" : "商城订单"} · {fmt(o.createdAt, "YYYY-MM-DD HH:mm")}
                </Text>
                <Badge tone={TONE[o.status] ?? "gray"}>{ORDER_STATUS[o.status as OrderStatus]}</Badge>
              </View>
              {o.kind === "event" ? (
                <View className="mt-2.5 flex gap-3">
                  <Img src={ev?.cover} className="h-16 w-16 shrink-0 rounded-xl" />
                  <View className="min-w-0 flex-1">
                    <View className="truncate font-semibold">{ev?.title}</View>
                    <View className="mt-1 text-[12px] text-muted">
                      {tt?.name} × {o.quantity}
                      {o.teamName && ` · ${o.teamName}`}
                    </View>
                    {o.auditStatus === "pending" && <Badge tone="orange">资质审核中</Badge>}
                  </View>
                </View>
              ) : (
                items.map((it) => (
                  <View key={it.id} className="mt-2.5 flex gap-3">
                    <Img src={it.image} className="h-14 w-14 shrink-0 rounded-xl" />
                    <View className="min-w-0 flex-1">
                      <View className="truncate text-[14px]">{it.title}</View>
                      <View className="text-[12px] text-muted">
                        {it.spec} × {it.qty}
                      </View>
                    </View>
                  </View>
                ))
              )}
              <View className="mt-2.5 flex items-center justify-end gap-2 border-0 border-t border-solid border-line pt-2.5 text-[13px]">
                实付 <Price cents={o.payAmount} size="sm" />
                {o.status === "pending" && <Text className="ml-2 rounded-full bg-brand-gradient px-3 py-1 text-[12px] text-white">去支付</Text>}
              </View>
            </View>
          ))
        )}
      </View>
    </View>
  );
}
