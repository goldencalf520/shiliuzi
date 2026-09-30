import Link from "next/link";
import { Bell, ChevronDown, ChevronLeft, ChevronRight, Gift, Search, Ticket, TicketCheck, Trophy } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { listBanners, listEvents } from "@/server/services/events";
import { unreadByCategory } from "@/server/services/messages";
import { cartCount } from "@/server/services/mall";
import { Carousel, SwitchList } from "@/components/carousel";
import { EventMini, EventRow } from "@/components/event";
import { Card, Empty, LinkButton } from "@/components/ui";
import { Mascot } from "@/components/mascot";
import { UserTabBar } from "@/components/tabbar";
import { SPORTS } from "@/shared/constants";

const QUICK = [
  { href: "/events?mode=compete", label: "赛事报名", sub: "报名参赛", icon: Trophy, color: "from-rose-400 to-brand-500" },
  { href: "/events?mode=watch", label: "观赛购票", sub: "现场观赛", icon: Ticket, color: "from-pink-400 to-rose-500" },
  { href: "/tickets", label: "电子票", sub: "便捷入场", icon: TicketCheck, color: "from-violet-400 to-indigo-500" },
  { href: "/mall?stub=1", label: "票根福利", sub: "优惠多多", icon: Gift, color: "from-sky-400 to-blue-500" },
];

const SPORT_CHIPS = [
  { key: "basketball", icon: "🏀" },
  { key: "football", icon: "⚽" },
  { key: "family", icon: "👨‍👧" },
  { key: "running", icon: "🏃" },
  { key: "badminton", icon: "🏸" },
  { key: "market", icon: "🎪" },
  { key: "swimming", icon: "🏊" },
] as const;

export const metadata = { title: "票务平台" };

export default async function TicketingHomePage() {
  const user = await getCurrentUser();
  const city = user?.city || "广州市";
  const [banners, featured, nearby, hot, unread, cart] = await Promise.all([
    listBanners("home"),
    listEvents({ featured: true, limit: 8 }),
    listEvents({ city, limit: 6 }),
    listEvents({ sort: "hot", limit: 6 }),
    user ? unreadByCategory(user.id) : Promise.resolve({ total: 0 }),
    user ? cartCount(user.id) : Promise.resolve(0),
  ]);

  return (
    <div className="bg-brand-soft pb-2">
      <header className="sticky top-0 z-30 flex items-center gap-2.5 bg-[#ffe9f0]/90 py-2.5 pr-4 pl-2 backdrop-blur">
        <Link href="/" aria-label="返回产业对接平台" className="-mr-1 flex h-9 w-7 shrink-0 items-center justify-center">
          <ChevronLeft size={22} />
        </Link>
        <Link href={`/events?city=${encodeURIComponent(city)}`} className="flex shrink-0 items-center text-[15px] font-semibold">
          {city.replace("市", "")}
          <ChevronDown size={16} />
        </Link>
        <Link href="/events?focus=1" className="flex h-9 flex-1 items-center gap-2 rounded-full bg-white px-3.5 text-[13px] text-gray-400">
          <Search size={16} />
          搜索赛事、球队、商家
        </Link>
        <Link href="/messages" className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white" aria-label="消息">
          <Bell size={19} />
          {unread.total > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{unread.total}</span>}
        </Link>
      </header>

      <div className="space-y-3 px-3">
        <Carousel slides={banners} />

        <div className="grid grid-cols-4 gap-2">
          {QUICK.map((q) => (
            <Link key={q.label} href={q.href} className="flex flex-col items-center rounded-2xl bg-white py-3 shadow-card">
              <span className={`flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br ${q.color} text-white shadow-md`}>
                <q.icon size={22} />
              </span>
              <span className="mt-1.5 text-[13px] font-semibold">{q.label}</span>
              <span className="text-[10px] text-muted">{q.sub}</span>
            </Link>
          ))}
        </div>

        <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3">
          {SPORT_CHIPS.map((c, i) => (
            <Link
              key={c.key}
              href={`/events?sport=${c.key}`}
              className={`flex h-8 shrink-0 items-center gap-1 rounded-full px-3 text-[13px] ${i === 0 ? "bg-brand-gradient text-white" : "bg-white text-gray-700"}`}
            >
              <span>{c.icon}</span>
              {SPORTS[c.key]}
            </Link>
          ))}
        </div>

        <Card className="p-3.5">
          <div className="mb-2.5 flex items-center justify-between">
            <h2 className="text-[16px] font-bold">精选推荐</h2>
            <Link href="/events" className="flex items-center text-xs text-muted">
              更多赛事 <ChevronRight size={14} />
            </Link>
          </div>
          <div className="no-scrollbar -mx-3.5 flex gap-2.5 overflow-x-auto px-3.5">
            {featured.map((e) => (
              <EventMini key={e.id} e={e} />
            ))}
          </div>
        </Card>

        <div className="flex gap-2">
          <Link href="/mall?stub=1" className="flex min-w-0 flex-1 items-center gap-2.5 rounded-card bg-gradient-to-r from-brand-100 to-brand-50 p-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient text-white">
              <Gift size={20} />
            </span>
            <div className="min-w-0">
              <p className="font-bold text-brand-600">票根福利</p>
              <p className="truncate text-[11px] text-brand-400">凭票根享周边商家优惠</p>
            </div>
            <span className="ml-auto shrink-0 rounded-full bg-white px-2 py-1 text-[11px] text-brand-500">去领取 ›</span>
          </Link>
          <div className="flex shrink-0 items-center gap-1 rounded-card bg-white px-2">
            {["优选", "乳业", "咖啡"].map((n, i) => (
              <span key={n} className={`flex h-8 w-8 items-center justify-center rounded-full text-[10px] font-bold text-white ${["bg-brand-500", "bg-blue-600", "bg-gray-900"][i]}`}>
                {n}
              </span>
            ))}
          </div>
        </div>

        {!user && (
          <Card className="flex items-center gap-3 p-3">
            <Mascot size={44} />
            <div className="min-w-0 flex-1">
              <p className="font-bold">登录石榴籽</p>
              <p className="text-xs text-muted">发现更多精彩赛事和专属福利</p>
            </div>
            <LinkButton href="/login" size="sm">
              立即登录
            </LinkButton>
          </Card>
        )}

        <Card className="p-3.5">
          <SwitchList
            tabs={[
              {
                key: "near",
                label: `${city.replace("市", "")}赛事`,
                content: nearby.length ? (
                  <div className="-mx-1 space-y-2">
                    {nearby.map((e) => (
                      <EventRow key={e.id} e={e} />
                    ))}
                  </div>
                ) : (
                  <Empty title="同城暂无赛事" desc="去看看全国热门赛事吧" />
                ),
              },
              {
                key: "hot",
                label: "热门赛事",
                content: (
                  <div className="-mx-1 space-y-2">
                    {hot.map((e) => (
                      <EventRow key={e.id} e={e} />
                    ))}
                  </div>
                ),
              },
            ]}
          />
          <Link href="/events" className="mt-3 flex items-center justify-center gap-1 text-xs text-muted">
            查看全部赛事 <ChevronRight size={13} />
          </Link>
        </Card>
      </div>
      <UserTabBar active="home" cartCount={cart} />
    </div>
  );
}
