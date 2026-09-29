import { Suspense } from "react";
import { CalendarDays, CircleDollarSign, ClipboardCheck, MapPin, Trophy, UsersRound } from "lucide-react";
import { listEvents, type EventFilter } from "@/server/services/events";
import { EventPoster, EventRow } from "@/components/event";
import { FilterGrid, SearchBox, type FilterDef } from "@/components/filters";
import { NavBar } from "@/components/client";
import { Empty, LinkButton } from "@/components/ui";
import { UserTabBar } from "@/components/tabbar";
import { CITIES, SPORTS } from "@/shared/constants";

export const metadata = { title: "赛事列表" };

const FILTERS: FilterDef[] = [
  { key: "city", label: "城市", icon: <MapPin size={16} className="text-brand-500" />, iconBg: "bg-brand-50", options: CITIES.map((c) => ({ value: c, label: c.replace("市", "") })) },
  { key: "sport", label: "运动类型", icon: <Trophy size={16} className="text-violet-500" />, iconBg: "bg-violet-50", options: Object.entries(SPORTS).map(([value, label]) => ({ value, label })) },
  {
    key: "time",
    label: "时间",
    icon: <CalendarDays size={16} className="text-sky-500" />,
    iconBg: "bg-sky-50",
    options: [
      { value: "week", label: "7天内" },
      { value: "month", label: "30天内" },
      { value: "later", label: "30天后" },
    ],
  },
  {
    key: "price",
    label: "价格",
    icon: <CircleDollarSign size={16} className="text-teal-500" />,
    iconBg: "bg-teal-50",
    options: [
      { value: "0-50", label: "50元以下" },
      { value: "50-100", label: "50-100元" },
      { value: "100-200", label: "100-200元" },
      { value: "200+", label: "200元以上" },
    ],
  },
  {
    key: "age",
    label: "年龄组",
    icon: <UsersRound size={16} className="text-rose-500" />,
    iconBg: "bg-rose-50",
    options: [
      { value: "kids", label: "少儿 ≤12" },
      { value: "teen", label: "青少年 13-17" },
      { value: "adult", label: "成人 18+" },
    ],
  },
  {
    key: "phase",
    label: "报名状态",
    icon: <ClipboardCheck size={16} className="text-indigo-500" />,
    iconBg: "bg-indigo-50",
    options: [
      { value: "open", label: "报名/售票中" },
      { value: "upcoming", label: "即将开始" },
      { value: "soldout", label: "已售罄" },
      { value: "ended", label: "已结束" },
    ],
  },
];

export default async function EventsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const events = await listEvents({
    q: sp.q,
    city: sp.city,
    sport: sp.sport,
    mode: sp.mode as EventFilter["mode"],
    phase: sp.phase as EventFilter["phase"],
    price: sp.price as EventFilter["price"],
    age: sp.age as EventFilter["age"],
    time: sp.time as EventFilter["time"],
  });
  const title = sp.mode === "watch" ? "观赛购票" : sp.mode === "compete" ? "赛事报名" : "赛事列表";
  return (
    <div>
      <NavBar title={title} back={false} />
      <div className="space-y-3 px-3 pt-2">
        <Suspense>
          <SearchBox placeholder="搜索赛事名称、城市或关键词" autoFocus={sp.focus === "1"} />
          <FilterGrid filters={FILTERS} />
        </Suspense>
        {events.length === 0 ? (
          <Empty title="没有找到相关赛事" desc="换个筛选条件试试吧" action={<LinkButton href="/events" className="w-full">清除筛选</LinkButton>} />
        ) : (
          <div className="space-y-3">
            <p className="px-1 text-xs text-muted">共 {events.length} 场赛事</p>
            {events.map((e) => (e.featured ? <EventPoster key={e.id} e={e} /> : <EventRow key={e.id} e={e} />))}
          </div>
        )}
      </div>
      <UserTabBar active="events" />
    </div>
  );
}
