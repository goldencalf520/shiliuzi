import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go, openWebLink } from "@/lib/nav";
import { run } from "@/lib/ui";
import { Badge, Card, Empty, Icon, Loading, Mascot, cn } from "@/components/ui";
import type { IconName } from "@/components/icon-data";
import type { Message } from "@/lib/types";
import { MESSAGE_CATEGORIES, type MessageCategory } from "@shared/constants";
import { fromNow } from "@shared/format";

const CATS: { key: MessageCategory; icon: IconName; color: string; bg: string; sub: string }[] = [
  { key: "event", icon: "megaphone", color: "#f43f5e", bg: "bg-rose-50", sub: "重要赛事信息" },
  { key: "order", icon: "shopping-bag", color: "#f97316", bg: "bg-orange-50", sub: "订单状态提醒" },
  { key: "community", icon: "messages-square", color: "#8b5cf6", bg: "bg-violet-50", sub: "评论与回复" },
  { key: "system", icon: "shield-check", color: "#3b82f6", bg: "bg-blue-50", sub: "平台公告规则" },
  { key: "service", icon: "headphones", color: "#10b981", bg: "bg-emerald-50", sub: "在线咨询服务" },
];

export default function Messages() {
  const [cat, setCat] = useState<MessageCategory | "">("");
  const { data, loading, reload } = usePageData(() => api<{ list: Message[]; unread: { byCategory: Record<string, number>; total: number } }>(`/messages${cat ? `?category=${cat}` : ""}`));
  const pick = (k: MessageCategory) => {
    setCat(cat === k ? "" : k);
    setTimeout(() => reload(), 0);
  };
  if (loading && !data) return <Loading />;
  const d = data!;
  return (
    <View className="min-h-screen pb-6">
      <View className="relative bg-gradient-to-b from-brand-50 to-page px-4 pt-3 pb-3">
        <View className="text-[26px] font-black">消息中心</View>
        <View className="text-[13px] text-muted">不错过任何重要消息</View>
        <Mascot size={80} className="absolute top-2 right-4" />
      </View>
      <View className="px-3">
        <View className="flex gap-2">
          {CATS.map((x) => (
            <View key={x.key} className={cn("relative flex flex-1 flex-col items-center rounded-2xl border-2 border-solid bg-white px-1 py-3 shadow-card", cat === x.key ? "border-brand-300" : "border-transparent")} onClick={() => pick(x.key)}>
              <View className={cn("flex h-10 w-10 items-center justify-center rounded-xl", x.bg)}>
                <Icon name={x.icon} size={20} color={x.color} />
              </View>
              <Text className="mt-1.5 text-[12px] font-semibold">{MESSAGE_CATEGORIES[x.key]}</Text>
              {!!d.unread.byCategory[x.key] && <Text className="absolute top-1 right-1 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{d.unread.byCategory[x.key]}</Text>}
            </View>
          ))}
        </View>
        <Card className="mt-3 p-4">
          <View className="mb-1 flex items-center justify-between">
            <Text className="font-bold">{cat ? MESSAGE_CATEGORIES[cat] : "消息列表"}</Text>
            {d.unread.total > 0 && (
              <Text className="text-[12px] text-blue-500" onClick={async () => (await run(() => api("/messages/read", { body: {} }), { success: "已全部标为已读" })) !== undefined && reload()}>
                全部已读
              </Text>
            )}
          </View>
          {d.list.length === 0 ? (
            <Empty title="暂无消息" />
          ) : (
            d.list.map((m) => {
              const c = CATS.find((x) => x.key === m.category) ?? CATS[3];
              return (
                <View
                  key={m.id}
                  className="flex items-start gap-3 border-0 border-b border-solid border-line py-3"
                  onClick={async () => {
                    if (!m.readAt) await api("/messages/read", { body: { ids: [m.id] } }).catch(() => {});
                    if (m.link) openWebLink(m.link);
                    else reload();
                  }}
                >
                  <View className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", c.bg)}>
                    <Icon name={c.icon} size={20} color={c.color} />
                  </View>
                  <View className="min-w-0 flex-1">
                    <View className="flex items-center gap-1.5">
                      <Text className={cn("truncate text-[14px]", m.readAt ? "text-gray-600" : "font-semibold")}>{m.title}</Text>
                      {m.pinned && <Badge>置顶</Badge>}
                      <Text className="ml-auto shrink-0 text-[11px] text-muted">{fromNow(m.createdAt)}</Text>
                    </View>
                    <View className="mt-0.5 truncate text-[12px] text-muted">{m.content}</View>
                  </View>
                  {!m.readAt && <View className="mt-5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
                </View>
              );
            })
          )}
        </Card>
        <View className="mt-3 text-center text-[12px] text-muted" onClick={() => go("/package-organizer/pages/home/index")}>
          赛事方 / 商家工作台消息请在对应工作台查看
        </View>
      </View>
    </View>
  );
}
