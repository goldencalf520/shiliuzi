import { Suspense } from "react";
import { pageOrg } from "@/server/auth";
import { eventDataCenter } from "@/server/services/organizer";
import { NavBar } from "@/components/client";
import { EventSelect } from "@/components/results-client";
import { AreaChart, BarList } from "@/components/chart";
import { Card } from "@/components/ui";
import { OrganizerTabBar } from "@/components/tabbar";
import { yuan } from "@/shared/format";

export const metadata = { title: "数据中心" };

export default async function DataPage({ searchParams }: { searchParams: Promise<{ eventId?: string }> }) {
  const sp = await searchParams;
  const { org } = await pageOrg("organizer", "/organizer/data");
  const eventId = sp.eventId ? Number(sp.eventId) : undefined;
  const d = await eventDataCenter(org.id, eventId);
  const revenue = d.types.reduce((a, t) => a + t.revenue, 0);
  const sold = d.types.reduce((a, t) => a + t.tt.sold, 0);
  const rate = d.verify.total ? Math.round((d.verify.used / d.verify.total) * 100) : 0;
  return (
    <div className="pb-4">
      <NavBar title="数据中心" tone="blue" back={false} />
      <div className="space-y-3 px-3 pt-3">
        <Suspense>
          <EventSelect events={d.events.map((e) => ({ id: e.id, title: e.title }))} allLabel="全部赛事" />
        </Suspense>
        <div className="grid grid-cols-3 gap-2">
          {[
            { l: "销售额", v: `¥${yuan(revenue, 0)}` },
            { l: "售出名额", v: sold },
            { l: "核销率", v: `${rate}%` },
          ].map((x) => (
            <Card key={x.l} className="p-3 text-center">
              <p className="text-[18px] font-bold text-sky-brand">{x.v}</p>
              <p className="text-xs text-muted">{x.l}</p>
            </Card>
          ))}
        </div>
        <Card className="p-4">
          <p className="mb-2 font-bold">近 14 天票务销售额</p>
          {d.trend.length ? <AreaChart width={360} color="#0684f6" data={d.trend.map((t) => ({ label: t.day, value: t.revenue }))} format={(v) => `¥${Math.round(v / 100)}`} /> : <p className="py-8 text-center text-sm text-muted">暂无数据</p>}
        </Card>
        <Card className="p-4">
          <p className="mb-3 font-bold">票种销售排行</p>
          <BarList color="bg-sky-400" rows={d.types.sort((a, b) => b.revenue - a.revenue).slice(0, 10).map((t) => ({ label: `${t.tt.name}${eventId ? "" : ` · ${t.title}`}`, value: t.revenue, sub: `${t.tt.sold} 张` }))} format={(v) => `¥${yuan(v, 0)}`} />
        </Card>
        <Card className="p-4">
          <p className="mb-2 font-bold">入场核销</p>
          <div className="h-3 rounded-full bg-gray-100">
            <div className="h-3 rounded-full bg-emerald-400" style={{ width: `${rate}%` }} />
          </div>
          <p className="mt-2 text-xs text-muted">
            已核销 {d.verify.used} / 共 {d.verify.total} 张电子票
          </p>
        </Card>
      </div>
      <OrganizerTabBar active="data" />
    </div>
  );
}
