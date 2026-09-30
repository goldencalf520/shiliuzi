import { useDidShow } from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go, takeTabQuery } from "@/lib/nav";
import { requireLogin, useMe } from "@/lib/session";
import { Avatar, Badge, Button, Empty, Icon, Loading, Mascot, Tabs } from "@/components/ui";
import { Masonry, type FeedItem } from "@/components/feed";
import { compactNum, fmt } from "@shared/format";

type Tab = "recommend" | "city" | "event" | "buddy" | "follow";

export default function Community() {
  const { me } = useMe();
  const [tab, setTab] = useState<Tab>("recommend");
  const [topic, setTopic] = useState<string | undefined>();
  useDidShow(() => {
    const q = takeTabQuery("/pages/community/index");
    if (q.tab) setTab(q.tab as Tab);
    if (q.topic) setTopic(q.topic);
  });
  const { data, loading, reload } = usePageData(async () => {
    const qs = `tab=${tab}${topic ? `&topic=${encodeURIComponent(topic)}` : ""}`;
    const [posts, topics, buddy] = await Promise.all([
      api<FeedItem[]>(`/posts?${qs}`),
      api<{ id: number; name: string; hot: boolean; discussions: number }[]>("/topics?limit=3"),
      tab === "recommend" ? api<FeedItem[]>("/posts?tab=buddy&limit=1") : Promise.resolve([]),
    ]);
    return { posts, topics, buddy: buddy[0] };
  });
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, topic]);

  const city = me?.city ?? "广州市";
  const feed = data?.posts.filter((p) => p.post.kind === "post") ?? [];
  return (
    <View className="min-h-screen pb-6">
      <View className="sticky top-0 z-30 bg-white">
        <View className="flex items-center gap-2.5 px-4 pt-2.5">
          <View className="flex shrink-0 items-center gap-0.5 text-[14px] font-semibold">
            <Icon name="map-pin" size={15} />
            {city.replace("市", "")}
          </View>
          <View className="flex h-9 flex-1 items-center gap-2 rounded-full bg-gray-100 px-3.5 text-[13px] text-gray-400">
            <Icon name="search" size={15} color="#9ca3af" /> 搜索赛事 / 话题 / 用户
          </View>
        </View>
        <Tabs
          className="px-2"
          value={tab}
          onChange={(v) => {
            setTopic(undefined);
            setTab(v);
          }}
          items={[
            { value: "recommend", label: "推荐" },
            { value: "city", label: "同城" },
            { value: "event", label: "赛事圈" },
            { value: "buddy", label: "找搭子" },
            { value: "follow", label: "关注" },
          ]}
        />
      </View>

      <View className="px-2.5 pt-2">
        {topic && (
          <View className="mb-2 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 text-[14px] text-blue-600">
            <Text># {topic}</Text>
            <Text className="text-[12px]" onClick={() => setTopic(undefined)}>
              清除
            </Text>
          </View>
        )}
        {tab === "recommend" && !topic && data && (
          <View className="mb-2 flex gap-2">
            <View className="relative flex-1 overflow-hidden rounded-2xl bg-gradient-to-br from-orange-50 to-rose-50 p-3">
              <View className="mb-2 font-bold">🔥 热门话题</View>
              {data.topics.map((t) => (
                <View key={t.id} className="flex items-center gap-1 py-1 text-[13px]" onClick={() => setTopic(t.name)}>
                  <Text className="rounded bg-brand-500 px-1 text-[10px] text-white">#</Text>
                  <Text className="truncate">{t.name}</Text>
                  {t.hot && <Badge tone="solid">热</Badge>}
                  <Text className="ml-auto text-[10px] text-muted">{compactNum(t.discussions)}</Text>
                </View>
              ))}
            </View>
            <View className="flex-1 rounded-2xl bg-gradient-to-br from-brand-50 to-pink-100 p-3">
              <View className="mb-2 flex items-center justify-between">
                <Text className="font-bold">找搭子</Text>
                <Text className="text-[12px] text-brand-500" onClick={() => setTab("buddy")}>
                  更多 ›
                </Text>
              </View>
              {data.buddy ? (
                <View className="rounded-xl bg-white p-2" onClick={() => go(`/package-community/pages/detail/index?id=${data.buddy!.post.id}`)}>
                  <Badge tone="orange">{data.buddy.post.buddySport}</Badge>
                  <View className="mt-1 truncate text-[13px] font-semibold">{data.buddy.post.content}</View>
                  <View className="mt-1 text-[11px] text-muted">
                    👥{data.buddy.post.buddyPeople}人 · {fmt(data.buddy.post.buddyTime, "W HH:mm")}
                  </View>
                  <View className="mt-1.5 rounded-full bg-brand-gradient py-1 text-center text-[12px] text-white">去看看</View>
                </View>
              ) : (
                <Text className="text-[12px] text-muted">暂无约球</Text>
              )}
            </View>
          </View>
        )}

        {loading && !data ? (
          <Loading />
        ) : tab === "buddy" ? (
          data?.posts.length ? (
            data.posts.map(({ post: p, author }) => (
              <View key={p.id} className="mb-2.5 rounded-card bg-white p-3.5 shadow-card" onClick={() => go(`/package-community/pages/detail/index?id=${p.id}`)}>
                <View className="flex items-center gap-2">
                  <Badge tone="orange">{p.buddySport}</Badge>
                  {p.pinned && <Badge>置顶</Badge>}
                  <Text className="ml-auto text-[12px] text-muted">📍{p.location ?? p.city}</Text>
                </View>
                <View className="mt-2 font-semibold">{p.content}</View>
                <View className="mt-2 flex items-center gap-3 text-[12px] text-muted">
                  <Text>👥 {p.buddyPeople}人局</Text>
                  <Text>🕘 {fmt(p.buddyTime, "MM-DD W HH:mm")}</Text>
                  <View className="ml-auto flex items-center gap-1">
                    <Avatar name={author.nickname} size={18} />
                    {author.nickname}
                  </View>
                </View>
              </View>
            ))
          ) : (
            <Empty title="暂无找搭子信息" />
          )
        ) : feed.length ? (
          <Masonry items={feed} />
        ) : (
          <Empty title={tab === "follow" ? (me ? "还没有关注的人" : "登录后查看关注动态") : "暂无动态"} desc="去发现更多有趣的球友吧" />
        )}

        <View className="mt-2 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-100 to-brand-50 p-3">
          <Mascot size={44} />
          <View className="flex-1">
            <View className="font-bold text-brand-600">加入石榴籽运动家</View>
            <View className="text-[11px] text-muted">记录运动生活 · 发现更多热爱</View>
          </View>
          <Button size="sm" onClick={() => requireLogin("/package-community/pages/publish/index") && go("/package-community/pages/publish/index")}>
            立即加入
          </Button>
        </View>
      </View>

      <View
        className="fixed right-4 bottom-6 z-40 flex h-14 w-14 flex-col items-center justify-center rounded-full bg-brand-gradient text-white shadow-float"
        onClick={() => requireLogin("/package-community/pages/publish/index") && go(`/package-community/pages/publish/index${tab === "buddy" ? "?kind=buddy" : ""}`)}
      >
        <Icon name="plus" size={24} color="#fff" />
        <Text className="text-[10px]">发动态</Text>
      </View>
    </View>
  );
}
