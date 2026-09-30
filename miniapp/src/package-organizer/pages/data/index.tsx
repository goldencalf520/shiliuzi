import { Picker, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { AreaChart, BarList } from "@/components/biz";
import { Card, Loading } from "@/components/ui";
import { ORGANIZER_TABS, WorkbenchBar, loadOrg } from "@/components/workbench";
import type { EventRow, TicketTypeRow } from "@/lib/types";
import { yuan } from "@shared/format";

interface Data {
  types: { tt: TicketTypeRow; title: string; revenue: number }[];
  trend: { day: string; revenue: number }[];
  verify: { used: number; total: number };
  events: EventRow[];
}

export default function DataCenter() {
  const params = useParams();
  const [eventId, setEventId] = useState(params.eventId ?? "");
  const { data, loading, reload } = usePageData(async () => {
    await loadOrg("organizer");
    return api<Data>(`/organizer/data${eventId ? `?eventId=${eventId}` : ""}`);
  });
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [eventId]);
  if (loading && !data) return <Loading />;
  const d = data!;
  const revenue = d.types.reduce((a, t) => a + t.revenue, 0);
  const sold = d.types.reduce((a, t) => a + t.tt.sold, 0);
  const rate = d.verify.total ? Math.round((d.verify.used / d.verify.total) * 100) : 0;
  return (
    <View className="px-3 pt-3">
      <Picker mode="selector" range={["全部赛事", ...d.events.map((e) => e.title)]} onChange={(e) => setEventId(Number(e.detail.value) === 0 ? "" : String(d.events[Number(e.detail.value) - 1].id))}>
        <View className="rounded-lg border border-solid border-gray-200 bg-white px-3 py-2.5 text-[14px]">{d.events.find((e) => String(e.id) === eventId)?.title ?? "全部赛事"} ▾</View>
      </Picker>
      <View className="mt-3 flex gap-2">
        {[
          ["销售额", `¥${yuan(revenue, 0)}`],
          ["售出名额", sold],
          ["核销率", `${rate}%`],
        ].map(([l, v]) => (
          <Card key={l as string} className="flex-1 p-3 text-center">
            <View className="text-[18px] font-bold text-sky-brand">{v}</View>
            <View className="text-[12px] text-muted">{l}</View>
          </Card>
        ))}
      </View>
      <Card className="mt-3 p-4">
        <View className="mb-2 font-bold">近 14 天票务销售额</View>
        {d.trend.length ? <AreaChart width={340} color="#0684f6" data={d.trend.map((t) => ({ label: t.day, value: t.revenue }))} format={(v) => `¥${Math.round(v / 100)}`} /> : <View className="py-8 text-center text-[14px] text-muted">暂无数据</View>}
      </Card>
      <Card className="mt-3 p-4">
        <View className="mb-3 font-bold">票种销售排行</View>
        <BarList color="bg-sky-400" rows={[...d.types].sort((a, b) => b.revenue - a.revenue).slice(0, 10).map((t) => ({ label: `${t.tt.name}${eventId ? "" : ` · ${t.title}`}`, value: t.revenue, sub: `${t.tt.sold} 张` }))} format={(v) => `¥${yuan(v, 0)}`} />
      </Card>
      <Card className="mt-3 p-4">
        <View className="mb-2 font-bold">入场核销</View>
        <View className="h-3 rounded-full bg-gray-100">
          <View className="h-3 rounded-full bg-emerald-400" style={{ width: `${rate}%` }} />
        </View>
        <View className="mt-2 text-[12px] text-muted">
          已核销 {d.verify.used} / 共 {d.verify.total} 张电子票
        </View>
      </Card>
      <WorkbenchBar items={ORGANIZER_TABS} active="data" tone="blue" />
    </View>
  );
}
