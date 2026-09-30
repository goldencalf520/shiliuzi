import { Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { confirm, run } from "@/lib/ui";
import { Badge, Button, Card, Empty, Img, Loading, Tabs } from "@/components/ui";
import { ORGANIZER_TABS, WorkbenchBar, loadOrg } from "@/components/workbench";
import type { EventRow } from "@/lib/types";
import { EVENT_PHASES, type EventPhase } from "@shared/constants";
import { PHASE_TONE } from "@shared/event";
import { fmt, yuan } from "@shared/format";

type Row = { event: EventRow; phase: EventPhase; registrations: number; ticketsSold: number; revenue: number };

export default function OrgEvents() {
  const params = useParams();
  const [tab, setTab] = useState(params.tab ?? "all");
  const { data, loading, reload } = usePageData(async () => {
    await loadOrg("organizer");
    return api<Row[]>(`/organizer/events?tab=${tab}`);
  });
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab]);
  const act = async (path: string, success: string, ask?: string) => {
    if (ask && !(await confirm(ask))) return;
    const r = await run(() => api<{ id?: number }>(path, { body: {} }), { success });
    if (r) {
      if (r.id && path.endsWith("/copy")) go(`/package-organizer/pages/event-edit/index?id=${r.id}`);
      else reload();
    }
  };
  return (
    <View className="min-h-screen">
      <View className="sticky top-0 z-20 bg-white px-2">
        <Tabs
          tone="blue"
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "全部" },
            { value: "registering", label: "报名中" },
            { value: "selling", label: "售票中" },
            { value: "ended", label: "已结束" },
            { value: "draft", label: "草稿/审核" },
          ]}
        />
      </View>
      <View className="px-3 pt-3">
        <Button className="mb-3 w-full" onClick={() => go("/package-organizer/pages/event-basic/index")}>
          + 新建赛事
        </Button>
        {loading && !data ? (
          <Loading />
        ) : !data?.length ? (
          <Empty title="暂无赛事" />
        ) : (
          data.map(({ event: ev, phase, registrations, ticketsSold, revenue }) => (
            <Card key={ev.id} className="mb-3 overflow-hidden">
              <View className="flex gap-3 p-3" onClick={() => go(`/package-organizer/pages/event-edit/index?id=${ev.id}`)}>
                <Img src={ev.cover} className="h-[80px] w-[112px] shrink-0 rounded-xl" />
                <View className="min-w-0 flex-1">
                  <View className="flex items-start gap-1.5">
                    <Text className="line-clamp-2 flex-1 text-[15px] font-bold">{ev.title}</Text>
                    <Badge tone={PHASE_TONE[phase]}>{EVENT_PHASES[phase]}</Badge>
                  </View>
                  <View className="mt-1.5 text-[12px] text-muted">🕘 {ev.startAt ? fmt(ev.startAt, "YYYY.MM.DD HH:mm") : "未设置时间"}</View>
                  <View className="truncate text-[12px] text-muted">
                    📍 {ev.province} {ev.city}
                  </View>
                  {ev.status === "rejected" && ev.rejectReason && <View className="mt-1 text-[12px] text-red-500">驳回：{ev.rejectReason}</View>}
                </View>
              </View>
              <View className="mx-3 flex rounded-xl bg-gray-50 py-2.5 text-center">
                <View className="flex-1">
                  <View className="text-[12px] text-muted">报名人数</View>
                  <View className="font-bold text-brand-500">{registrations}</View>
                </View>
                <View className="flex-1">
                  <View className="text-[12px] text-muted">售票数</View>
                  <View className="font-bold text-blue-500">{ticketsSold}</View>
                </View>
                <View className="flex-1">
                  <View className="text-[12px] text-muted">销售额</View>
                  <View className="font-bold text-brand-500">¥{yuan(revenue, 0)}</View>
                </View>
              </View>
              <View className="flex py-2 text-center text-[13px]">
                <Text className="flex-1 py-1.5" onClick={() => go(`/package-organizer/pages/event-edit/index?id=${ev.id}`)}>
                  编辑
                </Text>
                <Text className="flex-1 py-1.5" onClick={() => act(`/organizer/events/${ev.id}/copy`, "已复制为草稿")}>
                  复制
                </Text>
                {ev.status === "published" ? (
                  <Text className="flex-1 py-1.5 text-blue-500" onClick={() => act(`/organizer/events/${ev.id}/offline`, "已下架", "下架后用户将无法报名/购票，确定吗？")}>
                    下架
                  </Text>
                ) : ev.status === "pending" ? (
                  <Text className="flex-1 py-1.5 text-orange-500" onClick={() => act(`/organizer/events/${ev.id}/withdraw`, "已撤回")}>
                    撤回
                  </Text>
                ) : (
                  <Text className="flex-1 py-1.5 text-brand-500" onClick={() => act(`/organizer/events/${ev.id}/submit`, "已提交审核")}>
                    发布
                  </Text>
                )}
                <Text className="flex-1 py-1.5" onClick={() => go(`/package-organizer/pages/notify/index?eventId=${ev.id}`)}>
                  通知
                </Text>
                <Text className="flex-1 py-1.5" onClick={() => go(`/package-organizer/pages/data/index?eventId=${ev.id}`)}>
                  数据
                </Text>
              </View>
            </Card>
          ))
        )}
      </View>
      <WorkbenchBar items={ORGANIZER_TABS} active="events" tone="blue" />
    </View>
  );
}
