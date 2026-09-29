import Link from "next/link";
import { ChevronRight, MapPin, Clock } from "lucide-react";
import { pageUser } from "@/server/auth";
import { listMyTickets } from "@/server/services/tickets";
import { NavBar, Tabs } from "@/components/client";
import { Badge, Empty, LinkButton, cn } from "@/components/ui";
import { TICKET_STATUS, type TicketStatus } from "@/shared/constants";
import { fmt } from "@/shared/format";

export const metadata = { title: "我的票证" };

export default async function TicketsListPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "unused" } = await searchParams;
  const user = await pageUser("/tickets");
  const all = await listMyTickets(user.id);
  const list = all.filter(({ ticket }) => (tab === "all" ? true : tab === "pickup" ? ticket.kind === "pickup" : ticket.kind === "event" && (tab === "unused" ? ticket.status === "unused" : ticket.status !== "unused")));
  return (
    <div className="pb-6">
      <NavBar title="我的票证" />
      <div className="sticky top-12 z-20 bg-white px-2">
        <Tabs
          value={tab}
          items={[
            { value: "unused", label: "待使用", href: "/tickets?tab=unused", badge: all.filter((t) => t.ticket.kind === "event" && t.ticket.status === "unused").length },
            { value: "history", label: "已使用/失效", href: "/tickets?tab=history" },
            { value: "pickup", label: "自提券", href: "/tickets?tab=pickup" },
          ]}
        />
      </div>
      <div className="space-y-3 px-3 pt-3">
        {list.length === 0 && <Empty title="暂无票证" desc="报名或购票成功后，电子票会出现在这里" action={<LinkButton href="/events" className="w-full">去看看热门赛事</LinkButton>} />}
        {list.map(({ ticket: t, event: ev }) => {
          const active = t.status === "unused";
          return (
            <Link key={t.id} href={`/tickets/${t.code}`} className={cn("relative flex overflow-hidden rounded-card bg-white shadow-card", !active && "opacity-70")}>
              <div className={cn("flex w-24 shrink-0 flex-col items-center justify-center p-2 text-white", active ? "bg-brand-gradient" : "bg-gray-400")}>
                <span className="text-[11px] opacity-90">{t.kind === "pickup" ? "自提券" : "电子票"}</span>
                <span className="mt-1 text-center text-[13px] leading-tight font-bold">{t.typeName}</span>
              </div>
              <div className="min-w-0 flex-1 p-3">
                <div className="flex items-start gap-2">
                  <p className="line-clamp-2 flex-1 text-[14px] font-semibold">{t.title}</p>
                  <Badge tone={active ? "green" : "gray"}>{TICKET_STATUS[t.status as TicketStatus]}</Badge>
                </div>
                {ev ? (
                  <>
                    <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
                      <Clock size={12} /> {fmt(ev.startAt, "YYYY.MM.DD W HH:mm")}
                    </p>
                    <p className="flex items-center gap-1 truncate text-xs text-muted">
                      <MapPin size={12} /> {ev.venue}
                    </p>
                  </>
                ) : (
                  <p className="mt-1.5 text-xs text-muted">有效期至 {fmt(t.validUntil, "YYYY.MM.DD")}</p>
                )}
                <p className="mt-1 text-xs text-muted">持票人：{t.holderName}</p>
              </div>
              <ChevronRight size={16} className="mr-2 self-center text-gray-300" />
            </Link>
          );
        })}
      </div>
    </div>
  );
}
