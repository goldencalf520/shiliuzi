import Link from "next/link";
import { CircleCheck, Clock, Ticket, UsersRound } from "lucide-react";
import { pageOrg } from "@/server/auth";
import { listRegistrations } from "@/server/services/organizer";
import { Capsule, Tabs } from "@/components/client";
import { RegistrationActions } from "@/components/organizer-client";
import { RegFilters } from "@/components/reg-filters";
import { Mascot } from "@/components/mascot";
import { Badge, Empty, cn } from "@/components/ui";
import { OrganizerTabBar } from "@/components/tabbar";
import { AUDIT_STATUS, ORDER_STATUS, type AuditStatus, type OrderStatus } from "@/shared/constants";
import { fmt, maskName, maskPhone, yuan } from "@/shared/format";
import { Suspense } from "react";

export const metadata = { title: "报名管理" };

export default async function RegistrationsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { org } = await pageOrg("organizer", "/organizer/registrations");
  const tab = (sp.tab as "all" | "athlete" | "audience") ?? "all";
  const r = await listRegistrations(org.id, { tab, audit: sp.audit, status: sp.status, eventId: sp.eventId ? Number(sp.eventId) : undefined, ticketTypeId: sp.tt ? Number(sp.tt) : undefined, q: sp.q });
  const qs = (patch: Record<string, string | undefined>) => {
    const n = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/organizer/registrations?${n}`;
  };
  return (
    <div className="pb-4">
      <div className="bg-brand-gradient px-4 pt-2 pb-12 text-white">
        <div className="flex h-10 items-center justify-end">
          <Capsule dark />
        </div>
        <div className="flex items-center gap-3">
          <Mascot size={58} />
          <div>
            <h1 className="text-[24px] font-black">报名管理</h1>
            <p className="text-sm opacity-90">管理所有报名与购票记录</p>
          </div>
        </div>
      </div>
      <div className="relative z-10 -mt-8 px-3">
        <div className="rounded-card bg-white px-2 shadow-card">
          <Tabs
            value={tab}
            items={[
              { value: "all", label: "全部", href: qs({ tab: undefined }), badge: r.counts.all },
              { value: "athlete", label: "运动员报名", href: qs({ tab: "athlete" }), badge: r.counts.athlete },
              { value: "audience", label: "观众报名", href: qs({ tab: "audience" }), badge: r.counts.audience },
            ]}
          />
        </div>
        <Suspense>
          <RegFilters events={r.events} ticketTypes={(r.ticketTypes ?? []).map((t) => ({ id: t.id, name: t.name, eventId: t.eventId }))} />
        </Suspense>
      </div>
      <div className="space-y-3 px-3 pt-3">
        {r.rows.length === 0 && <Empty title="暂无报名记录" />}
        {r.rows.map(({ order: o, buyer, ticketType: tt, isAthlete, holders, tickets, event }) => {
          const first = holders[0];
          const used = tickets.filter((t) => t.status === "used").length;
          const statusBadge =
            o.status === "refunding" ? (
              <Badge tone="purple">退款申请中</Badge>
            ) : o.status === "refunded" ? (
              <Badge tone="gray">已退款</Badge>
            ) : o.auditStatus === "pending" ? (
              <Badge tone="orange">
                <Clock size={11} /> 待审核
              </Badge>
            ) : used > 0 ? (
              <Badge tone="green">
                <CircleCheck size={11} /> 已核销 {used}/{tickets.length}
              </Badge>
            ) : o.auditStatus === "approved" ? (
              <Badge tone="green">已通过</Badge>
            ) : (
              <Badge tone="blue">未核销</Badge>
            );
          return (
            <div key={o.id} className="flex gap-3 rounded-card bg-white p-3 shadow-card">
              <div className={cn("flex w-[72px] shrink-0 flex-col items-center justify-center rounded-xl text-center text-[11px]", isAthlete ? "bg-blue-50 text-blue-600" : "bg-brand-50 text-brand-500")}>
                <span className={cn("flex h-10 w-10 items-center justify-center rounded-full text-white", isAthlete ? "bg-blue-500" : "bg-brand-500")}>{isAthlete ? <UsersRound size={20} /> : <Ticket size={20} />}</span>
                <span className="mt-1.5">{isAthlete ? "运动员报名" : "观众报名"}</span>
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-start gap-2">
                  <p className="text-[16px] font-bold">
                    {o.teamName ?? maskName(first?.name)}
                    {first?.gender && <span className={first.gender === "male" ? "text-blue-500" : "text-pink-500"}> {first.gender === "male" ? "♂" : "♀"}</span>}
                    {first?.age != null && !o.teamName && <span className="ml-1 text-xs font-normal text-muted">{first.age}岁</span>}
                  </p>
                  <span className="ml-auto">{statusBadge}</span>
                </div>
                <p className="mt-0.5 text-xs text-muted">
                  {o.teamName ? `${holders.length} 人：${holders.map((h) => maskName(h.name)).join("、")}` : `手机号：${maskPhone(buyer.phone)}`}
                </p>
                <p className="text-[11px] text-muted">
                  {fmt(o.paidAt, "YYYY-MM-DD HH:mm")} · {event.title}
                </p>
                <div className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 rounded-lg bg-gray-50 p-2 text-[12px]">
                  <span>
                    <span className="text-muted">{isAthlete ? "组别 " : "票种 "}</span>
                    {tt?.name}
                  </span>
                  <span>
                    <span className="text-muted">金额 </span>¥{yuan(o.payAmount)}
                  </span>
                  <span>
                    <span className="text-muted">审核 </span>
                    <span className={o.auditStatus === "pending" ? "text-orange-500" : "text-emerald-600"}>{AUDIT_STATUS[o.auditStatus as AuditStatus]}</span>
                  </span>
                  <span>
                    <span className="text-muted">订单 </span>
                    {ORDER_STATUS[o.status as OrderStatus]}
                  </span>
                  {tickets[0]?.seat && (
                    <span className="col-span-2">
                      <span className="text-muted">座位 </span>
                      {tickets[0].seat}
                    </span>
                  )}
                </div>
                <div className="mt-2">
                  <RegistrationActions orderId={o.id} audit={o.auditStatus} status={o.status} ticketCode={tickets[0]?.code} />
                </div>
              </div>
            </div>
          );
        })}
        <Link href="/organizer/verify" className="block text-center text-xs text-muted">
          去核销入场 ›
        </Link>
      </div>
      <OrganizerTabBar active="registrations" />
    </div>
  );
}
