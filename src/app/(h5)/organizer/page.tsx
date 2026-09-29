import Link from "next/link";
import { BadgeCheck, BarChart3, ChevronRight, ClipboardCheck, FilePlus2, Flag, Megaphone, ScanLine, ShieldAlert, Trophy, UsersRound, Wallet, FileBadge2 } from "lucide-react";
import { pageOrg } from "@/server/auth";
import { organizerDashboard } from "@/server/services/organizer";
import { Capsule } from "@/components/client";
import { Mascot } from "@/components/mascot";
import { Badge, Delta, Img, cn } from "@/components/ui";
import { OrganizerTabBar } from "@/components/tabbar";
import { EVENT_PHASES } from "@/shared/constants";
import { fmt, yuan } from "@/shared/format";

export const metadata = { title: "赛事方工作台" };

const STEPS = ["创建", "报名", "分组", "比赛", "成绩"];

export default async function OrganizerHome() {
  const { org } = await pageOrg("organizer", "/organizer");
  const d = await organizerDashboard(org.id);
  const st = d.stats;
  return (
    <div className="pb-4">
      <div className="relative overflow-hidden bg-sky-gradient px-4 pt-2 pb-24 text-white">
        <div className="flex h-10 items-center justify-end">
          <Capsule dark />
        </div>
        <h1 className="text-[26px] font-black">赛事方工作台</h1>
        <p className="flex items-center text-sm opacity-90">
          石榴籽体育赛事运营平台 <ChevronRight size={14} />
        </p>
        <div className="mt-4 flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white ring-4 ring-white/40">
            <Mascot size={50} />
          </span>
          <div>
            <p className="flex items-center gap-1 text-[18px] font-bold">
              {org.name} {org.verified && <BadgeCheck size={18} />}
            </p>
            <span className="rounded-full bg-white/25 px-2 py-0.5 text-xs">赛事组织方</span>
          </div>
        </div>
        <Mascot size={120} className="absolute top-12 -right-4 opacity-95" />
      </div>
      <div className="relative z-10 -mt-20 space-y-3 px-3">
        <div className="grid grid-cols-3 gap-y-4 rounded-card bg-white p-4 shadow-card">
          {[
            { icon: <ClipboardCheck className="text-blue-500" />, l: "今日报名", v: `${st.regToday}`, u: "人", sub: <Delta now={st.regToday} prev={st.regYesterday} /> },
            { icon: <Wallet className="text-orange-500" />, l: "票务销售额", v: `¥${yuan(st.salesTotal, 0)}`, sub: <span>今日 ¥{yuan(st.salesToday, 0)}</span> },
            { icon: <ShieldAlert className="text-amber-500" />, l: "待审核报名", v: `${st.pendingAudit}`, u: "人", sub: st.refunding ? <span className="text-violet-500">退款 {st.refunding}</span> : <span>无退款</span> },
            { icon: <ScanLine className="text-violet-500" />, l: "待核销", v: `${st.toVerify}`, u: "张", sub: <span>今日已核 {st.verifiedToday}</span> },
            { icon: <BarChart3 className="text-emerald-500" />, l: "已发布成绩", v: `${st.results}`, u: "项", sub: <span>成绩证书</span> },
            { icon: <Wallet className="text-sky-500" />, l: "待结算", v: `¥${yuan(st.unsettled, 0)}`, sub: <span>赛后 7 天结算</span> },
          ].map((x) => (
            <div key={x.l} className="flex gap-2 px-1">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gray-50">{x.icon}</span>
              <div className="min-w-0">
                <p className="text-[11px] text-muted">{x.l}</p>
                <p className="truncate text-[17px] font-bold tabular-nums">
                  {x.v}
                  {x.u && <span className="ml-0.5 text-xs font-normal text-muted">{x.u}</span>}
                </p>
                <p className="text-[10px] text-muted">{x.sub}</p>
              </div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-4 gap-y-4 rounded-card bg-white p-4 shadow-card">
          {[
            { l: "新建赛事", href: "/organizer/events/new", icon: <FilePlus2 className="text-white" />, bg: "bg-sky-500" },
            { l: "赛事管理", href: "/organizer/events", icon: <Trophy className="text-white" />, bg: "bg-orange-400" },
            { l: "报名管理", href: "/organizer/registrations", icon: <UsersRound className="text-white" />, bg: "bg-emerald-500" },
            { l: "成绩录入", href: "/organizer/results", icon: <FileBadge2 className="text-white" />, bg: "bg-violet-500" },
            { l: "票务核销", href: "/organizer/verify", icon: <ScanLine className="text-white" />, bg: "bg-rose-500" },
            { l: "发布通知", href: "/organizer/notify", icon: <Megaphone className="text-white" />, bg: "bg-blue-500" },
            { l: "数据中心", href: "/organizer/data", icon: <BarChart3 className="text-white" />, bg: "bg-amber-500" },
            { l: "赛事审核", href: "/organizer/events?tab=draft", icon: <Flag className="text-white" />, bg: "bg-teal-500" },
          ].map((x) => (
            <Link key={x.l} href={x.href} className="flex flex-col items-center gap-1.5 text-[13px]">
              <span className={cn("flex h-11 w-11 items-center justify-center rounded-2xl shadow-sm", x.bg)}>{x.icon}</span>
              {x.l}
            </Link>
          ))}
        </div>

        {d.progress && (
          <Link href={`/organizer/events/${d.progress.event.id}`} className="flex gap-3 rounded-card bg-white p-3.5 shadow-card">
            <Img src={d.progress.event.cover} className="h-[108px] w-[96px] shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <div className="flex items-start gap-2">
                <p className="line-clamp-2 flex-1 text-[15px] font-bold">{d.progress.event.title}</p>
                <Badge tone="blue">{EVENT_PHASES[d.progress.phase]}</Badge>
              </div>
              <p className="mt-1 truncate text-xs text-muted">📍 {d.progress.event.venue}</p>
              <p className="text-xs text-muted">🗓 {fmt(d.progress.event.startAt, "YYYY.MM.DD")} – {fmt(d.progress.event.endAt, "YYYY.MM.DD")}</p>
              <div className="mt-2 flex items-center">
                {STEPS.map((s, i) => (
                  <div key={s} className="flex flex-1 flex-col items-center">
                    <div className="flex w-full items-center">
                      <span className={cn("h-0.5 flex-1", i === 0 ? "bg-transparent" : i < d.progress!.step ? "bg-blue-500" : "bg-gray-200")} />
                      <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px]", i < d.progress!.step ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-500")}>
                        {i < d.progress!.step - 1 ? "✓" : i + 1}
                      </span>
                      <span className={cn("h-0.5 flex-1", i === STEPS.length - 1 ? "bg-transparent" : i < d.progress!.step - 1 ? "bg-blue-500" : "bg-gray-200")} />
                    </div>
                    <span className="mt-1 text-[10px] text-muted">{s}</span>
                  </div>
                ))}
              </div>
            </div>
          </Link>
        )}

        <div className="rounded-card bg-white p-4 shadow-card">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="font-bold">今日待办</h3>
            <span className="text-xs text-muted">全部待办 {d.todos.length}</span>
          </div>
          {d.todos.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted">🎉 暂无待办，一切顺利</p>
          ) : (
            d.todos.map((t) => (
              <Link key={t.key} href={t.href} className="flex items-center gap-2 py-2.5 text-[14px]">
                <span className="h-2 w-2 rounded-full bg-blue-500" />
                <span className="flex-1">{t.text}</span>
                <Badge tone={t.level === "高" ? "brand" : t.level === "中" ? "orange" : "green"}>{t.level}</Badge>
                <ChevronRight size={15} className="text-gray-300" />
              </Link>
            ))
          )}
        </div>
      </div>
      <OrganizerTabBar active="home" pending={st.pendingAudit} />
    </div>
  );
}
