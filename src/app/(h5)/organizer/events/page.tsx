import Link from "next/link";
import { BarChart3, Clock, MapPin, Pencil, Plus } from "lucide-react";
import { pageOrg } from "@/server/auth";
import { listOrgEvents } from "@/server/services/organizer";
import { Tabs, Capsule } from "@/components/client";
import { OrgEventActions } from "@/components/organizer-client";
import { Mascot } from "@/components/mascot";
import { Badge, Empty, Img, cn } from "@/components/ui";
import { OrganizerTabBar } from "@/components/tabbar";
import { EVENT_PHASES } from "@/shared/constants";
import { PHASE_TONE } from "@/shared/event";
import { fmt, yuan } from "@/shared/format";

export const metadata = { title: "赛事管理" };

export default async function OrgEventsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "all" } = await searchParams;
  const { org } = await pageOrg("organizer", "/organizer/events");
  const list = await listOrgEvents(org.id, tab);
  return (
    <div className="pb-28">
      <div className="bg-brand-gradient px-4 pt-2 pb-12 text-white">
        <div className="flex h-10 items-center justify-end">
          <Capsule dark />
        </div>
        <div className="flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white">
            <Mascot size={50} />
          </span>
          <div>
            <h1 className="text-[24px] font-black">赛事管理</h1>
            <p className="text-sm opacity-90">高效管理每一场精彩赛事</p>
          </div>
        </div>
      </div>
      <div className="relative z-10 -mt-8 px-3">
        <div className="rounded-card bg-white px-2 shadow-card">
          <Tabs
            value={tab}
            items={[
              { value: "all", label: "全部", href: "/organizer/events" },
              { value: "registering", label: "报名中", href: "/organizer/events?tab=registering" },
              { value: "selling", label: "售票中", href: "/organizer/events?tab=selling" },
              { value: "ended", label: "已结束", href: "/organizer/events?tab=ended" },
              { value: "draft", label: "草稿/审核", href: "/organizer/events?tab=draft" },
            ]}
          />
        </div>
      </div>
      <div className="space-y-3 px-3 pt-3">
        {list.length === 0 && <Empty title="暂无赛事" desc="点击下方按钮创建你的第一场赛事" />}
        {list.map(({ event: ev, phase, registrations, ticketsSold, revenue }) => (
          <div key={ev.id} className="overflow-hidden rounded-card bg-white shadow-card">
            <Link href={`/organizer/events/${ev.id}`} className="flex gap-3 p-3">
              <Img src={ev.cover} className="h-[92px] w-[132px] shrink-0 rounded-xl" />
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-1.5">
                  <p className="line-clamp-2 flex-1 text-[15px] font-bold">{ev.title}</p>
                  <Badge tone={PHASE_TONE[phase]}>{ev.mode === "watch" && phase === "registering" ? "售票中" : EVENT_PHASES[phase]}</Badge>
                </div>
                <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
                  <Clock size={12} /> {ev.startAt ? `${fmt(ev.startAt, "YYYY.MM.DD HH:mm")} - ${fmt(ev.endAt, "MM.DD HH:mm")}` : "未设置时间"}
                </p>
                <p className="flex items-center gap-1 truncate text-xs text-muted">
                  <MapPin size={12} /> {ev.province} {ev.city}
                </p>
                {ev.rejectReason && ev.status === "rejected" && <p className="mt-1 text-xs text-red-500">驳回：{ev.rejectReason}</p>}
              </div>
            </Link>
            <div className="mx-3 grid grid-cols-3 divide-x divide-line rounded-xl bg-gray-50 py-2.5 text-center">
              <div>
                <p className="text-xs text-muted">报名人数</p>
                <p className="font-bold text-brand-500">
                  {registrations} <span className="text-xs font-normal text-muted">人</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">售票数</p>
                <p className="font-bold text-blue-500">
                  {ticketsSold} <span className="text-xs font-normal text-muted">张</span>
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">销售额</p>
                <p className="font-bold text-brand-500">¥{yuan(revenue)}</p>
              </div>
            </div>
            <div className={cn("grid grid-cols-5 px-1 py-2 text-[13px]")}>
              <Link href={`/organizer/events/${ev.id}`} className="flex items-center justify-center gap-1 py-1.5">
                <Pencil size={14} /> 编辑
              </Link>
              <OrgEventActions eventId={ev.id} status={ev.status} />
              <Link href={`/organizer/data?eventId=${ev.id}`} className="flex items-center justify-center gap-1 py-1.5">
                <BarChart3 size={14} /> 数据
              </Link>
            </div>
          </div>
        ))}
      </div>
      <Link href="/organizer/events/new" className="fixed bottom-[84px] left-1/2 z-40 flex h-12 w-[70%] max-w-[340px] -translate-x-1/2 items-center justify-center gap-2 rounded-full bg-brand-gradient text-[16px] font-semibold text-white shadow-float">
        <Plus size={20} /> 新建赛事
      </Link>
      <OrganizerTabBar active="events" />
    </div>
  );
}
