import Link from "next/link";
import { CalendarClock, ChevronRight, MapPin } from "lucide-react";
import { pageUser } from "@/server/auth";
import { listMyOrders } from "@/server/services/orders";
import { listMyCertificates } from "@/server/services/certificates";
import { NavBar, Tabs } from "@/components/client";
import { Mascot } from "@/components/mascot";
import { Badge, Img, LinkButton, btnClass, cn } from "@/components/ui";
import { AWARDS, type Award } from "@/shared/constants";
import { fmt, fmtRange } from "@/shared/format";

export const metadata = { title: "我的赛事" };

export default async function MyEventsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "reg" } = await searchParams;
  const user = await pageUser("/me/events");
  const [orders, certs] = await Promise.all([listMyOrders(user.id, "event"), listMyCertificates(user.id)]);
  const now = Date.now();
  const valid = orders.filter((r) => ["pending", "paid", "completed", "refunding"].includes(r.order.status) && r.event);
  const ended = (r: (typeof valid)[number]) => (r.event?.endAt?.getTime() ?? 0) < now;
  const reg = valid.filter((r) => !ended(r) && (r.ticketType?.kind === "athlete" || r.ticketType?.kind === "family"));
  const watch = valid.filter((r) => !ended(r) && (r.ticketType?.kind === "audience" || r.ticketType?.kind === "vip"));
  const past = valid.filter(ended);
  const list = tab === "watch" ? watch : tab === "ended" ? past : reg;
  const empty = (tab === "cert" ? certs.length : list.length) === 0;
  const certOf = (eventId: number) => certs.find((c) => c.cert.eventId === eventId);

  return (
    <div className="pb-8">
      <NavBar title="我的赛事" />
      <div className="px-3 pt-1">
        <div className="relative overflow-hidden rounded-card bg-brand-gradient p-5 text-white">
          <p className="text-[22px] font-black italic">爱我石榴籽</p>
          <p className="text-[22px] font-black italic">运动向未来</p>
          <p className="mt-1 text-xs opacity-90">快乐运动 · 健康成长</p>
          <Mascot size={110} mood="cheer" className="absolute -right-1 -bottom-3" />
        </div>
      </div>
      <div className="sticky top-12 z-20 mt-2 bg-page px-2">
        <Tabs
          value={tab}
          items={[
            { value: "reg", label: "报名中", href: "/me/events?tab=reg", badge: reg.length },
            { value: "watch", label: "观赛票", href: "/me/events?tab=watch", badge: watch.length },
            { value: "ended", label: "已结束", href: "/me/events?tab=ended", badge: past.length },
            { value: "cert", label: "成绩证书", href: "/me/events?tab=cert", badge: certs.length },
          ]}
        />
      </div>
      {empty ? (
        <div className="flex flex-col items-center px-8 pt-8 text-center">
          <div className="relative">
            <div className="absolute inset-x-4 bottom-0 h-16 rounded-2xl bg-gradient-to-b from-sky-400 to-blue-600" />
            <Mascot size={150} />
          </div>
          <p className="mt-5 text-[20px] font-black">✦ 还没有赛事记录 ✦</p>
          <p className="mt-2 text-sm leading-relaxed text-muted">
            你还没有参加过任何赛事哦
            <br />
            快去发现更多精彩赛事，开启你的运动之旅吧！❤️
          </p>
          <LinkButton href="/events" size="lg" className="mt-6 w-full">
            去看看热门赛事 ›
          </LinkButton>
          <div className="mt-8 grid w-full grid-cols-3 text-center text-xs">
            {[
              ["🏆", "发现热门赛事", "丰富赛事等你来"],
              ["📅", "报名参与", "轻松报名不迷路"],
              ["🥇", "记录成长", "见证每一次突破"],
            ].map(([i, t, d]) => (
              <div key={t}>
                <p className="text-3xl">{i}</p>
                <p className="mt-1 font-semibold">{t}</p>
                <p className="text-muted">{d}</p>
              </div>
            ))}
          </div>
        </div>
      ) : tab === "cert" ? (
        <div className="grid grid-cols-2 gap-3 px-3 pt-3">
          {certs.map(({ cert, event }) => (
            <Link key={cert.id} href={`/certificates/${cert.id}`} className="overflow-hidden rounded-card bg-white shadow-card">
              <div className="flex aspect-[4/3] flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50">
                <span className="text-4xl">🏅</span>
                <span className="mt-1 text-[18px] font-black text-brand-500">{AWARDS[cert.award as Award]}</span>
              </div>
              <div className="p-2.5">
                <p className="line-clamp-2 text-[13px] font-semibold">{event.title}</p>
                <p className="mt-1 text-[11px] text-muted">{cert.groupName}</p>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="space-y-3 px-3 pt-3">
          {list.map(({ order: o, event: ev, ticketType: tt }) => {
            const isWatch = tt?.kind === "audience" || tt?.kind === "vip";
            const cert = ev ? certOf(ev.id) : undefined;
            return (
              <div key={o.id} className="flex gap-3 rounded-card bg-white p-3 shadow-card">
                <div className="relative h-[120px] w-[104px] shrink-0 overflow-hidden rounded-xl">
                  <Img src={ev!.cover} className="h-full w-full" />
                  <span className={cn("absolute top-0 left-0 rounded-br-lg px-1.5 py-0.5 text-[10px] text-white", tab === "ended" ? "bg-gray-500" : isWatch ? "bg-sky-500" : "bg-brand-500")}>
                    {tab === "ended" ? "已结束" : isWatch ? "观赛票" : "报名中"}
                  </span>
                </div>
                <div className="flex min-w-0 flex-1 flex-col">
                  <Link href={`/events/${ev!.id}`} className="flex items-start gap-1">
                    <p className="line-clamp-2 flex-1 text-[15px] font-semibold">{ev!.title}</p>
                    <ChevronRight size={16} className="text-gray-300" />
                  </Link>
                  <p className="mt-1 flex items-center gap-1 text-xs text-muted">
                    <CalendarClock size={12} /> {fmtRange(ev!.startAt, ev!.endAt)}
                  </p>
                  <p className="flex items-center gap-1 truncate text-xs text-muted">
                    <MapPin size={12} /> {ev!.city?.replace("市", "")} {ev!.venue}
                  </p>
                  <p className="mt-1 text-xs">
                    订单状态：
                    {o.status === "pending" ? (
                      <span className="text-orange-500">待支付</span>
                    ) : o.auditStatus === "pending" ? (
                      <span className="text-orange-500">报名审核中</span>
                    ) : tab === "ended" ? (
                      <span className="text-muted">已结束</span>
                    ) : (
                      <span className="text-blue-500">{isWatch ? "购票成功" : "报名成功"}</span>
                    )}
                  </p>
                  <div className="mt-auto flex gap-2 pt-2">
                    {tab === "ended" ? (
                      <>
                        <Link href={`/orders/${o.id}`} className={cn(btnClass("ghost", "xs"), "flex-1 rounded-lg")}>
                          查看订单
                        </Link>
                        {cert ? (
                          <Link href={`/certificates/${cert.cert.id}`} className={cn(btnClass("outline", "xs"), "flex-1 rounded-lg")}>
                            查看证书
                          </Link>
                        ) : (
                          <span className={cn(btnClass("ghost", "xs"), "flex-1 rounded-lg text-muted")}>成绩待发布</span>
                        )}
                      </>
                    ) : (
                      <>
                        <Link href={`/events/${ev!.id}#schedule`} className={cn(btnClass("ghost", "xs"), "flex-1 rounded-lg")}>
                          查看赛程
                        </Link>
                        <Link href={`/orders/${o.id}`} className={cn(btnClass(isWatch ? "blue" : "primary", "xs"), "flex-1 rounded-lg shadow-none")}>
                          {o.status === "pending" ? "去支付" : isWatch ? "查看电子票" : "查看报名"}
                        </Link>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
