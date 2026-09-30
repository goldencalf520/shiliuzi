import { Picker, Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { toQuery } from "@/lib/qs";
import { confirm, prompt, run } from "@/lib/ui";
import { Badge, Button, Card, Empty, Icon, Loading, Tabs, cn } from "@/components/ui";
import { ORGANIZER_TABS, WorkbenchBar, loadOrg } from "@/components/workbench";
import type { Holder, Order, Ticket, TicketTypeRow } from "@/lib/types";
import { AUDIT_STATUS, ORDER_STATUS, type AuditStatus, type OrderStatus } from "@shared/constants";
import { fmt, maskName, maskPhone, yuan } from "@shared/format";

interface Reg {
  rows: { order: Order; buyer: { nickname: string; phone: string }; ticketType: TicketTypeRow | null; isAthlete: boolean; holders: Holder[]; tickets: Ticket[]; event: { id: number; title: string } }[];
  counts: { all: number; athlete: number; audience: number };
  events: { id: number; title: string }[];
}
const AUDITS = [
  ["", "审核状态"],
  ["pending", "待审核"],
  ["approved", "已通过"],
  ["rejected", "已驳回"],
] as const;

export default function Registrations() {
  const params = useParams();
  const [tab, setTab] = useState("all");
  const [audit, setAudit] = useState(params.audit ?? "");
  const [status, setStatus] = useState(params.status ?? "");
  const [eventId, setEventId] = useState("");
  const { data, loading, reload } = usePageData(async () => {
    await loadOrg("organizer");
    return api<Reg>(`/organizer/registrations?${toQuery({ tab, audit, status, eventId })}`);
  });
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, audit, status, eventId]);
  const act = async (fn: () => Promise<unknown>, success: string) => (await run(fn, { success })) !== undefined && reload();
  const evs = data?.events ?? [];
  return (
    <View className="min-h-screen">
      <View className="sticky top-0 z-20 bg-white px-2 pb-2">
        <Tabs
          tone="blue"
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "全部", badge: data?.counts.all },
            { value: "athlete", label: "运动员报名", badge: data?.counts.athlete },
            { value: "audience", label: "观众报名", badge: data?.counts.audience },
          ]}
        />
        <View className="flex gap-2 text-[12px]">
          <Picker mode="selector" range={AUDITS.map((a) => a[1])} onChange={(e) => setAudit(AUDITS[Number(e.detail.value)][0])} className="flex-1">
            <View className="rounded-lg border border-solid border-gray-200 px-2 py-1.5">{AUDITS.find((a) => a[0] === audit)?.[1] ?? "审核状态"} ▾</View>
          </Picker>
          <Picker mode="selector" range={["全部赛事", ...evs.map((e) => e.title)]} onChange={(e) => setEventId(Number(e.detail.value) === 0 ? "" : String(evs[Number(e.detail.value) - 1].id))} className="flex-1">
            <View className="truncate rounded-lg border border-solid border-gray-200 px-2 py-1.5">{evs.find((e) => String(e.id) === eventId)?.title ?? "全部赛事"} ▾</View>
          </Picker>
          <Picker mode="selector" range={["全部订单", "已支付", "退款中", "已退款"]} onChange={(e) => setStatus(["", "paid", "refunding", "refunded"][Number(e.detail.value)])} className="flex-1">
            <View className="rounded-lg border border-solid border-gray-200 px-2 py-1.5">{status ? ORDER_STATUS[status as OrderStatus] : "全部订单"} ▾</View>
          </Picker>
        </View>
      </View>
      <View className="px-3 pt-3">
        {loading && !data ? (
          <Loading />
        ) : !data?.rows.length ? (
          <Empty title="暂无报名记录" />
        ) : (
          data.rows.map(({ order: o, buyer, ticketType: tt, isAthlete, holders, tickets, event }) => {
            const first = holders[0];
            const used = tickets.filter((t) => t.status === "used").length;
            return (
              <Card key={o.id} className="mb-3 flex gap-3 p-3">
                <View className={cn("flex w-[64px] shrink-0 flex-col items-center justify-center rounded-xl text-center text-[11px]", isAthlete ? "bg-blue-50 text-blue-600" : "bg-brand-50 text-brand-500")}>
                  <Icon name={isAthlete ? "users-round" : "ticket"} size={22} color={isAthlete ? "#2563eb" : "#fc2a74"} />
                  <Text className="mt-1">{isAthlete ? "运动员" : "观众"}</Text>
                </View>
                <View className="min-w-0 flex-1">
                  <View className="flex items-start gap-2">
                    <Text className="text-[16px] font-bold">{o.teamName ?? maskName(first?.name)}</Text>
                    <View className="ml-auto">
                      {o.status === "refunding" ? (
                        <Badge tone="purple">退款申请中</Badge>
                      ) : o.status === "refunded" ? (
                        <Badge tone="gray">已退款</Badge>
                      ) : o.auditStatus === "pending" ? (
                        <Badge tone="orange">待审核</Badge>
                      ) : used ? (
                        <Badge tone="green">
                          已核销 {used}/{tickets.length}
                        </Badge>
                      ) : (
                        <Badge tone="blue">未核销</Badge>
                      )}
                    </View>
                  </View>
                  <View className="text-[12px] text-muted">{o.teamName ? `${holders.length} 人：${holders.map((h) => maskName(h.name)).join("、")}` : `手机号：${maskPhone(buyer.phone)}`}</View>
                  <View className="truncate text-[11px] text-muted">
                    {fmt(o.paidAt, "MM-DD HH:mm")} · {event.title}
                  </View>
                  <View className="mt-2 flex flex-wrap rounded-lg bg-gray-50 p-2 text-[12px]">
                    <Text className="w-1/2">
                      <Text className="text-muted">{isAthlete ? "组别 " : "票种 "}</Text>
                      {tt?.name}
                    </Text>
                    <Text className="w-1/2">
                      <Text className="text-muted">金额 </Text>¥{yuan(o.payAmount)}
                    </Text>
                    <Text className="w-1/2">
                      <Text className="text-muted">审核 </Text>
                      {AUDIT_STATUS[o.auditStatus as AuditStatus]}
                    </Text>
                    {tickets[0]?.seat && (
                      <Text className="w-1/2">
                        <Text className="text-muted">座位 </Text>
                        {tickets[0].seat}
                      </Text>
                    )}
                  </View>
                  <View className="mt-2 flex gap-2">
                    {o.auditStatus === "pending" && o.status === "paid" ? (
                      <>
                        <Button variant="green" size="sm" className="flex-1 rounded-lg" onClick={() => act(() => api(`/organizer/orders/${o.id}/audit`, { body: { approve: true } }), "已审核通过")}>
                          ✓ 审核通过
                        </Button>
                        <Button
                          variant="danger"
                          size="sm"
                          className="flex-1 rounded-lg"
                          onClick={async () => {
                            const reason = await prompt("驳回后将自动全额退款，请填写原因", "如：年龄不符合组别要求");
                            if (reason !== null) act(() => api(`/organizer/orders/${o.id}/audit`, { body: { approve: false, reason: reason || "资质不符合要求" } }), "已驳回并退款");
                          }}
                        >
                          ⊗ 驳回
                        </Button>
                      </>
                    ) : o.status === "refunding" ? (
                      <>
                        <Button variant="outline" size="sm" className="flex-1 rounded-lg" onClick={async () => (await confirm("同意该退款申请？")) && act(() => api(`/organizer/orders/${o.id}/refund`, { body: { action: "approve" } }), "已退款")}>
                          同意退款
                        </Button>
                        <Button variant="ghost" size="sm" className="flex-1 rounded-lg" onClick={async () => (await confirm("拒绝该退款申请？")) && act(() => api(`/organizer/orders/${o.id}/refund`, { body: { action: "reject" } }), "已拒绝")}>
                          拒绝
                        </Button>
                      </>
                    ) : o.status === "paid" ? (
                      <Button variant="ghost" size="sm" className="flex-1 rounded-lg" onClick={async () => (await confirm("主动为该订单全额退款？", { danger: true })) && act(() => api(`/organizer/orders/${o.id}/refund`, { body: { action: "approve" } }), "已退款")}>
                        退款处理
                      </Button>
                    ) : null}
                  </View>
                </View>
              </Card>
            );
          })
        )}
      </View>
      <WorkbenchBar items={ORGANIZER_TABS} active="registrations" tone="blue" />
    </View>
  );
}
