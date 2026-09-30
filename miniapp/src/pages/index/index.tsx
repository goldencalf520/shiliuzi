import Taro, { useShareAppMessage } from "@tarojs/taro";
import { Image, ScrollView, Swiper, SwiperItem, Text, View } from "@tarojs/components";
import { useState } from "react";
import { api, assetUrl } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { useMe } from "@/lib/session";
import { go, openWebLink } from "@/lib/nav";
import { Button, Card, Empty, Icon, Loading, Mascot, cn } from "@/components/ui";
import { EventMini, EventRow } from "@/components/biz";
import type { EventCard } from "@/lib/types";
import { SPORTS } from "@shared/constants";
import type { IconName } from "@/components/icon-data";

const QUICK: { url: string; label: string; sub: string; icon: IconName; color: string }[] = [
  { url: "/pages/events/index?mode=compete", label: "赛事报名", sub: "报名参赛", icon: "trophy", color: "from-rose-400 to-brand-500" },
  { url: "/pages/events/index?mode=watch", label: "观赛购票", sub: "现场观赛", icon: "ticket", color: "from-pink-400 to-rose-500" },
  { url: "/package-order/pages/ticket-list/index", label: "电子票", sub: "便捷入场", icon: "ticket-check", color: "from-violet-400 to-indigo-500" },
  { url: "/pages/mall/index?stub=1", label: "票根福利", sub: "优惠多多", icon: "gift", color: "from-sky-400 to-blue-500" },
];
const CHIPS = [
  ["basketball", "🏀"],
  ["football", "⚽"],
  ["family", "👨‍👧"],
  ["running", "🏃"],
  ["badminton", "🏸"],
  ["market", "🎪"],
  ["swimming", "🏊"],
] as const;

interface Home {
  banners: { id: number; title: string; image: string; link: string | null }[];
  featured: EventCard[];
  nearby: EventCard[];
  hot: EventCard[];
  unread: number;
}

export default function Index() {
  const { me } = useMe();
  const city = me?.city || "广州市";
  const [tab, setTab] = useState<"near" | "hot">("near");
  const { data, loading } = usePageData<Home>(async () => {
    const [banners, featured, nearby, hot, msgs] = await Promise.all([
      api<Home["banners"]>("/app/banners?position=home").catch(() => []),
      api<EventCard[]>("/events?featured=1&limit=8"),
      api<EventCard[]>(`/events?city=${encodeURIComponent(city)}&limit=6`),
      api<EventCard[]>("/events?sort=hot&limit=6"),
      me ? api<{ unread: { total: number } }>("/messages", { silent401: true }).catch(() => null) : Promise.resolve(null),
    ]);
    if (msgs) Taro.setTabBarBadge({ index: 4, text: String(msgs.unread.total) }).catch(() => {});
    return { banners, featured, nearby, hot, unread: msgs?.unread.total ?? 0 };
  });
  useShareAppMessage(() => ({ title: "爱我石榴籽 · 赛事报名与运动社区", path: "/pages/index/index" }));

  if (loading && !data) return <Loading />;
  const d = data!;
  return (
    <View className="min-h-screen bg-brand-soft pb-4">
      <View className="flex items-center gap-2.5 px-4 py-2.5">
        <View className="flex shrink-0 items-center text-[15px] font-semibold" onClick={() => go(`/pages/events/index?city=${encodeURIComponent(city)}`)}>
          {city.replace("市", "")}
          <Icon name="chevron-down" size={16} />
        </View>
        <View className="flex h-9 flex-1 items-center gap-2 rounded-full bg-white px-3.5 text-[13px] text-gray-400" onClick={() => go("/pages/events/index?focus=1")}>
          <Icon name="search" size={16} color="#9ca3af" />
          搜索赛事、球队、商家
        </View>
        <View className="relative flex h-9 w-9 items-center justify-center rounded-full bg-white" onClick={() => go("/package-user/pages/messages/index")}>
          <Icon name="bell" size={19} />
          {d.unread > 0 && <Text className="absolute -top-0.5 -right-0.5 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{d.unread}</Text>}
        </View>
      </View>

      <View className="px-3">
        {d.banners.length > 0 && (
          <Swiper className="h-[140px] overflow-hidden rounded-card" autoplay circular indicatorDots indicatorColor="rgba(255,255,255,.5)" indicatorActiveColor="#fff">
            {d.banners.map((b) => (
              <SwiperItem key={b.id} onClick={() => openWebLink(b.link)}>
                <Image src={assetUrl(b.image)} mode="aspectFill" className="h-full w-full" />
              </SwiperItem>
            ))}
          </Swiper>
        )}

        <View className="mt-3 flex gap-2">
          {QUICK.map((q) => (
            <View key={q.label} className="flex flex-1 flex-col items-center rounded-2xl bg-white py-3 shadow-card" onClick={() => go(q.url)}>
              <View className={cn("flex h-11 w-11 items-center justify-center rounded-2xl bg-gradient-to-br", q.color)}>
                <Icon name={q.icon} size={22} color="#fff" />
              </View>
              <Text className="mt-1.5 text-[13px] font-semibold">{q.label}</Text>
              <Text className="text-[10px] text-muted">{q.sub}</Text>
            </View>
          ))}
        </View>

        <ScrollView scrollX className="mt-3 whitespace-nowrap" enhanced showScrollbar={false}>
          {CHIPS.map(([k, e], i) => (
            <View key={k} className={cn("mr-2 inline-flex h-8 items-center rounded-full px-3 text-[13px]", i === 0 ? "bg-brand-gradient text-white" : "bg-white text-gray-700")} onClick={() => go(`/pages/events/index?sport=${k}`)}>
              {e} {SPORTS[k]}
            </View>
          ))}
        </ScrollView>

        <Card className="mt-3 p-3.5">
          <View className="mb-2.5 flex items-center justify-between">
            <Text className="text-[16px] font-bold">精选推荐</Text>
            <View className="flex items-center text-[12px] text-muted" onClick={() => go("/pages/events/index")}>
              更多赛事 <Icon name="chevron-right" size={14} color="#8a8a93" />
            </View>
          </View>
          <ScrollView scrollX className="whitespace-nowrap" enhanced showScrollbar={false}>
            {d.featured.map((e) => (
              <View key={e.id} className="mr-2.5 inline-block">
                <EventMini e={e} />
              </View>
            ))}
          </ScrollView>
        </Card>

        <View className="mt-3 flex items-center gap-2.5 rounded-card bg-gradient-to-r from-brand-100 to-brand-50 p-3" onClick={() => go("/pages/mall/index?stub=1")}>
          <View className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-gradient">
            <Icon name="gift" size={20} color="#fff" />
          </View>
          <View className="flex-1">
            <View className="font-bold text-brand-600">票根福利</View>
            <View className="text-[11px] text-brand-400">凭票根享周边商家优惠</View>
          </View>
          <Text className="rounded-full bg-white px-2 py-1 text-[11px] text-brand-500">去领取 ›</Text>
        </View>

        {!me && (
          <Card className="mt-3 flex items-center gap-3 p-3">
            <Mascot size={44} />
            <View className="flex-1">
              <View className="font-bold">登录石榴籽</View>
              <View className="text-[12px] text-muted">发现更多精彩赛事和专属福利</View>
            </View>
            <Button size="sm" onClick={() => go("/pages/login/index")}>
              立即登录
            </Button>
          </Card>
        )}

        <Card className="mt-3 p-3.5">
          <View className="mb-3 flex gap-6">
            {(
              [
                ["near", `${city.replace("市", "")}赛事`],
                ["hot", "热门赛事"],
              ] as const
            ).map(([k, l]) => (
              <View key={k} className={cn("relative pb-1.5 text-[16px]", tab === k ? "font-bold" : "text-gray-500")} onClick={() => setTab(k)}>
                {l}
                {tab === k && <View className="absolute bottom-0 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full bg-brand-500" />}
              </View>
            ))}
          </View>
          {(tab === "near" ? d.nearby : d.hot).length === 0 ? (
            <Empty title="同城暂无赛事" desc="去看看全国热门赛事吧" />
          ) : (
            (tab === "near" ? d.nearby : d.hot).map((e) => (
              <View key={e.id} className="mb-2">
                <EventRow e={e} />
              </View>
            ))
          )}
          <View className="mt-1 text-center text-[12px] text-muted" onClick={() => go("/pages/events/index")}>
            查看全部赛事 ›
          </View>
        </Card>
      </View>
    </View>
  );
}
