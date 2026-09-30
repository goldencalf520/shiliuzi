import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { requireLogin } from "@/lib/session";
import { Badge, Button, Empty, Icon, Loading, Tabs, cn } from "@/components/ui";
import type { EventRow, Ticket } from "@/lib/types";
import { TICKET_STATUS, type TicketStatus } from "@shared/constants";
import { fmt } from "@shared/format";

export default function TicketList() {
  const params = useParams();
  const [tab, setTab] = useState(params.tab ?? "unused");
  const { data, loading } = usePageData(async () => {
    if (!requireLogin("/package-order/pages/ticket-list/index")) throw new Error("请先登录");
    return api<{ ticket: Ticket; event: EventRow | null }[]>("/tickets");
  });
  const all = data ?? [];
  const list = all.filter(({ ticket: t }) => (tab === "pickup" ? t.kind === "pickup" : t.kind === "event" && (tab === "unused" ? t.status === "unused" : t.status !== "unused")));
  return (
    <View className="min-h-screen">
      <View className="sticky top-0 z-20 bg-white px-2">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "unused", label: "待使用", badge: all.filter((t) => t.ticket.kind === "event" && t.ticket.status === "unused").length },
            { value: "history", label: "已使用/失效" },
            { value: "pickup", label: "自提券" },
          ]}
        />
      </View>
      <View className="px-3 pt-3">
        {loading && !data ? (
          <Loading />
        ) : list.length === 0 ? (
          <Empty title="暂无票证" desc="报名或购票成功后，电子票会出现在这里" action={<Button onClick={() => go("/pages/events/index")}>去看看热门赛事</Button>} />
        ) : (
          list.map(({ ticket: t, event: ev }) => {
            const active = t.status === "unused";
            return (
              <View key={t.id} className={cn("mb-3 flex overflow-hidden rounded-card bg-white shadow-card", !active && "opacity-70")} onClick={() => go(`/package-order/pages/ticket/index?code=${t.code}`)}>
                <View className={cn("flex w-24 shrink-0 flex-col items-center justify-center p-2 text-white", active ? "bg-brand-gradient" : "bg-gray-400")}>
                  <Text className="text-[11px]">{t.kind === "pickup" ? "自提券" : "电子票"}</Text>
                  <Text className="mt-1 text-center text-[13px] leading-tight font-bold">{t.typeName}</Text>
                </View>
                <View className="min-w-0 flex-1 p-3">
                  <View className="flex items-start gap-2">
                    <View className="line-clamp-2 flex-1 text-[14px] font-semibold">{t.title}</View>
                    <Badge tone={active ? "green" : "gray"}>{TICKET_STATUS[t.status as TicketStatus]}</Badge>
                  </View>
                  {ev ? (
                    <>
                      <View className="mt-1.5 flex items-center gap-1 text-[12px] text-muted">
                        <Icon name="clock" size={12} color="#8a8a93" /> {fmt(ev.startAt, "YYYY.MM.DD W HH:mm")}
                      </View>
                      <View className="flex items-center gap-1 truncate text-[12px] text-muted">
                        <Icon name="map-pin" size={12} color="#8a8a93" /> {ev.venue}
                      </View>
                    </>
                  ) : (
                    <View className="mt-1.5 text-[12px] text-muted">有效期至 {fmt(t.validUntil, "YYYY.MM.DD")}</View>
                  )}
                  <View className="mt-1 text-[12px] text-muted">持票人：{t.holderName}</View>
                </View>
              </View>
            );
          })
        )}
      </View>
    </View>
  );
}
