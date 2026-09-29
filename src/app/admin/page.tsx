import Link from "next/link";
import { adminDashboard, recentAuditLogs } from "@/server/services/admin";
import { Kpi, Panel } from "@/components/admin/ui";
import { AreaChart, BarList } from "@/components/chart";
import { fmt, yuan } from "@/shared/format";

export const metadata = { title: "数据概览" };

export default async function AdminHome() {
  const [d, logs] = await Promise.all([adminDashboard(), recentAuditLogs(12)]);
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <Kpi label="平台累计 GMV" value={`¥${yuan(d.gmv.total, 0)}`} sub={`赛事 ¥${yuan(d.gmv.event, 0)} · 商城 ¥${yuan(d.gmv.mall, 0)}`} />
        <Kpi label="今日成交" value={`¥${yuan(d.today.revenue, 0)}`} sub={`${d.today.orders} 笔订单 · 核销 ${d.verifyToday} 次`} tone="blue" />
        <Kpi label="注册用户" value={d.users} sub={`近 7 天新增 ${d.newUsers}`} tone="green" />
        <Kpi label="上架赛事 / 入驻主体" value={`${d.publishedEvents} / ${d.orgs}`} sub={`社区动态 ${d.posts} 条`} tone="violet" />
      </div>
      <div className="grid gap-4 md:grid-cols-3">
        {[
          { l: "待审核赛事", n: d.pendingEvents, href: "/admin/events?status=pending", c: "text-orange-500" },
          { l: "待审核入驻", n: d.pendingOrgs, href: "/admin/orgs?status=pending", c: "text-brand-500" },
          { l: "待处理退款", n: d.refunding, href: "/admin/orders?status=refunding", c: "text-violet-500" },
        ].map((x) => (
          <Link key={x.l} href={x.href} className="flex items-center justify-between rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100 hover:ring-brand-200">
            <span className="text-[15px]">{x.l}</span>
            <span className={`text-[28px] font-bold ${x.c}`}>{x.n}</span>
          </Link>
        ))}
      </div>
      <div className="grid gap-5 xl:grid-cols-3">
        <Panel title="近 14 天成交额" className="xl:col-span-2">
          <AreaChart width={720} height={240} data={d.trend.map((t) => ({ label: t.day, value: t.event, value2: t.mall }))} series={["赛事", "商城"]} format={(v) => `¥${Math.round(v / 100)}`} />
        </Panel>
        <Panel title="赛事销售 TOP5">
          <BarList rows={d.topEvents.map((e) => ({ label: e.title, value: e.revenue, sub: `${e.orders} 单` }))} format={(v) => `¥${yuan(v, 0)}`} />
        </Panel>
      </div>
      <Panel title="最近操作日志">
        {logs.length === 0 ? (
          <p className="text-sm text-muted">暂无操作</p>
        ) : (
          <ul className="divide-y divide-gray-100 text-[13px]">
            {logs.map(({ log, operator }) => (
              <li key={log.id} className="flex gap-4 py-2">
                <span className="w-36 shrink-0 text-muted">{fmt(log.createdAt, "MM-DD HH:mm:ss")}</span>
                <span className="w-24 shrink-0">{operator?.nickname}</span>
                <span className="w-32 shrink-0 font-mono text-xs text-gray-500">{log.action}</span>
                <span className="text-gray-600">
                  {log.target} {log.detail && `· ${log.detail}`}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  );
}
