import Link from "next/link";
import { Bell, ChevronRight, Clock, MapPin, Plus, Search, Users } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { hotTopics, listPosts, type FeedTab } from "@/server/services/community";
import { unreadByCategory } from "@/server/services/messages";
import { FeedCardView } from "@/components/community";
import { Tabs } from "@/components/client";
import { Mascot } from "@/components/mascot";
import { Avatar, Badge, Empty, LinkButton } from "@/components/ui";
import { UserTabBar } from "@/components/tabbar";
import { compactNum, fmt } from "@/shared/format";

export const metadata = { title: "社区" };

export default async function CommunityPage({ searchParams }: { searchParams: Promise<{ tab?: string; topic?: string }> }) {
  const sp = await searchParams;
  const tab = (["recommend", "city", "event", "buddy", "follow"].includes(sp.tab ?? "") ? sp.tab : "recommend") as FeedTab;
  const user = await getCurrentUser();
  const city = user?.city ?? "广州市";
  const [posts, topics, buddies, unread] = await Promise.all([
    listPosts({ tab, userId: user?.id, city, topic: sp.topic }),
    hotTopics(3),
    tab === "recommend" ? listPosts({ tab: "buddy", limit: 1 }) : Promise.resolve([]),
    user ? unreadByCategory(user.id) : Promise.resolve({ total: 0 }),
  ]);
  const buddy = buddies[0];
  const feed = tab === "buddy" ? [] : posts.filter((p) => p.post.kind === "post");
  const buddyList = tab === "buddy" ? posts : [];

  return (
    <div className="min-h-dvh pb-4">
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur">
        <div className="flex items-center gap-2.5 px-4 pt-2.5">
          <span className="flex shrink-0 items-center gap-0.5 text-[14px] font-semibold">
            <MapPin size={15} />
            {city.replace("市", "")}
          </span>
          <Link href="/community?tab=recommend" className="flex h-9 flex-1 items-center gap-2 rounded-full bg-gray-100 px-3.5 text-[13px] text-gray-400">
            <Search size={15} /> 搜索赛事 / 话题 / 用户
          </Link>
          <Link href="/messages?c=community" className="relative" aria-label="消息">
            <Bell size={22} />
            {unread.total > 0 && <span className="absolute -top-1 -right-1.5 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{unread.total}</span>}
          </Link>
        </div>
        <Tabs
          className="px-2"
          value={tab}
          items={[
            { value: "recommend", label: "推荐", href: "/community" },
            { value: "city", label: "同城", href: "/community?tab=city" },
            { value: "event", label: "赛事圈", href: "/community?tab=event" },
            { value: "buddy", label: "找搭子", href: "/community?tab=buddy" },
            { value: "follow", label: "关注", href: "/community?tab=follow" },
          ]}
        />
      </header>

      <div className="px-2.5 pt-2">
        {sp.topic && (
          <div className="mb-2 flex items-center justify-between rounded-xl bg-blue-50 px-3 py-2 text-[14px] text-blue-600">
            <span># {sp.topic}</span>
            <Link href="/community" className="text-xs">
              清除
            </Link>
          </div>
        )}
        {tab === "recommend" && !sp.topic && (
          <div className="mb-2 grid grid-cols-2 gap-2">
            <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-orange-50 to-rose-50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="font-bold">🔥 热门话题</p>
              </div>
              {topics.map((t) => (
                <Link key={t.id} href={`/community?topic=${encodeURIComponent(t.name)}`} className="flex items-center gap-1 py-1 text-[13px]">
                  <span className="flex h-4 w-4 items-center justify-center rounded bg-brand-500 text-[10px] text-white">#</span>
                  <span className="truncate">{t.name}</span>
                  {t.hot && <Badge tone="solid" className="px-1">热</Badge>}
                  <span className="ml-auto text-[10px] text-muted">{compactNum(t.discussions)}</span>
                </Link>
              ))}
              <Mascot size={50} className="absolute -right-1 -bottom-2 opacity-90" />
            </div>
            <div className="rounded-2xl bg-gradient-to-br from-brand-50 to-pink-100/50 p-3">
              <div className="mb-2 flex items-center justify-between">
                <p className="font-bold">找搭子</p>
                <Link href="/community?tab=buddy" className="flex items-center text-xs text-brand-500">
                  更多 <ChevronRight size={12} />
                </Link>
              </div>
              {buddy ? (
                <Link href={`/community/${buddy.post.id}`} className="block rounded-xl bg-white p-2">
                  <div className="flex items-center gap-1">
                    <Badge tone="orange">{buddy.post.buddySport}</Badge>
                    <span className="truncate text-[10px] text-muted">📍{buddy.post.city?.replace("市", "")}</span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-[13px] font-semibold">{buddy.post.content}</p>
                  <p className="mt-1 flex items-center gap-2 text-[11px] text-muted">
                    <span className="flex items-center gap-0.5">
                      <Users size={11} />
                      {buddy.post.buddyPeople}人
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Clock size={11} />
                      {fmt(buddy.post.buddyTime, "W HH:mm")}
                    </span>
                  </p>
                  <span className="mt-1.5 block rounded-full bg-brand-gradient py-1 text-center text-xs text-white">去看看</span>
                </Link>
              ) : (
                <p className="text-xs text-muted">暂无约球</p>
              )}
            </div>
          </div>
        )}

        {tab === "buddy" ? (
          buddyList.length ? (
            <div className="space-y-2.5">
              {buddyList.map(({ post: p, author }) => (
                <Link key={p.id} href={`/community/${p.id}`} className="block rounded-card bg-white p-3.5 shadow-card">
                  <div className="flex items-center gap-2">
                    <Badge tone="orange">{p.buddySport}</Badge>
                    {p.pinned && <Badge tone="brand">置顶</Badge>}
                    <span className="ml-auto text-xs text-muted">📍{p.location ?? p.city}</span>
                  </div>
                  <p className="mt-2 font-semibold">{p.content}</p>
                  <div className="mt-2 flex items-center gap-3 text-xs text-muted">
                    <span className="flex items-center gap-1">
                      <Users size={13} />
                      {p.buddyPeople}人局
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock size={13} />
                      {fmt(p.buddyTime, "MM-DD W HH:mm")}
                    </span>
                    <span className="ml-auto flex items-center gap-1">
                      <Avatar name={author.nickname} size={18} />
                      {author.nickname}
                    </span>
                  </div>
                </Link>
              ))}
            </div>
          ) : (
            <Empty title="暂无找搭子信息" action={<LinkButton href="/community/new?kind=buddy" className="w-full">发起约球</LinkButton>} />
          )
        ) : feed.length ? (
          <div className="columns-2 gap-2">
            {feed.map(({ post: p, author, liked }) => (
              <FeedCardView key={p.id} loggedIn={!!user} p={{ id: p.id, content: p.content, images: p.images, isVideo: p.isVideo, topics: p.topics, likes: p.likes, views: p.views, liked, author }} />
            ))}
          </div>
        ) : (
          <Empty title={tab === "follow" ? (user ? "还没有关注的人" : "登录后查看关注动态") : "暂无动态"} desc="去发现更多有趣的球友吧" />
        )}

        <div className="mt-2 flex items-center gap-3 rounded-2xl bg-gradient-to-r from-brand-100 to-brand-50 p-3">
          <Mascot size={44} />
          <div className="flex-1">
            <p className="font-bold text-brand-600">加入石榴籽运动家</p>
            <p className="text-[11px] text-muted">记录运动生活 · 发现更多热爱</p>
          </div>
          <LinkButton href="/community/new" size="sm">
            立即加入
          </LinkButton>
        </div>
      </div>

      <Link href={user ? `/community/new${tab === "buddy" ? "?kind=buddy" : ""}` : "/login?next=/community/new"} className="fixed right-[max(16px,calc(50%-224px))] bottom-24 z-40 flex h-14 w-14 flex-col items-center justify-center rounded-full bg-brand-gradient text-white shadow-float">
        <Plus size={24} />
        <span className="text-[10px]">发动态</span>
      </Link>
      <UserTabBar active="community" />
    </div>
  );
}
