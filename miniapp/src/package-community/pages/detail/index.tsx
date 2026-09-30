import { useShareAppMessage } from "@tarojs/taro";
import { Image, Swiper, SwiperItem, Text, View } from "@tarojs/components";
import { useState } from "react";
import { api, assetUrl } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { requireLogin, useMe } from "@/lib/session";
import { run, toast } from "@/lib/ui";
import { Avatar, Badge, BottomBar, Button, ErrorView, Icon, Img, Loading, Sheet, TextArea, cn } from "@/components/ui";
import type { Author, Post } from "@/lib/types";
import { compactNum, fmt, fromNow } from "@shared/format";

interface Detail {
  post: Post;
  author: Author;
  comments: { comment: { id: number; content: string; likes: number; city: string | null; createdAt: string }; author: Author }[];
  liked: boolean;
  favorited: boolean;
  following: boolean;
  event: { id: number; title: string; cover: string | null } | null;
}

export default function PostDetail() {
  const { id } = useParams();
  const { me } = useMe();
  const { data: d, loading, error, reload, setData } = usePageData(() => api<Detail>(`/posts/${id}`), { reloadOnShow: false });
  const [hot, setHot] = useState(true);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  useShareAppMessage(() => {
    api(`/posts/${id}/share`, { body: {} }).catch(() => {});
    return { title: d?.post.content.slice(0, 30) ?? "石榴籽社区", path: `/package-community/pages/detail/index?id=${id}` };
  });
  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { post: p, author } = d;
  const guard = () => requireLogin(`/package-community/pages/detail/index?id=${id}`);
  const comments = hot ? d.comments : [...d.comments].sort((a, b) => new Date(b.comment.createdAt).getTime() - new Date(a.comment.createdAt).getTime());

  return (
    <View className="pb-2">
      <View className="bg-white">
        <View className="flex items-center gap-3 px-4 py-3">
          <Avatar name={author.nickname} src={author.avatar} size={44} />
          <View className="min-w-0 flex-1">
            <View className="flex items-center gap-1.5 font-semibold">
              {author.nickname} <Badge tone="purple">Lv.{author.level}</Badge>
            </View>
            <View className="text-[12px] text-muted">
              {fromNow(p.createdAt)}
              {p.topics[0] && ` · 来自 ${p.topics[0]}兴趣圈`}
            </View>
          </View>
          {me?.id !== author.id && (
            <View
              className={cn("rounded-full px-4 py-1.5 text-[13px]", d.following ? "bg-gray-100 text-gray-500" : "border border-solid border-brand-400 text-brand-500")}
              onClick={async () => {
                if (!guard()) return;
                const r = await run(() => api<{ following: boolean }>(`/users/${author.id}/follow`, { body: {} }));
                if (r) setData({ ...d, following: r.following });
              }}
            >
              {d.following ? "已关注" : "+ 关注"}
            </View>
          )}
        </View>
        <View className="flex flex-wrap gap-2 px-4">
          {p.topics.map((t) => (
            <Text key={t} className="rounded-lg bg-brand-50 px-2 py-1 text-[13px] text-brand-500" onClick={() => go(`/pages/community/index?topic=${encodeURIComponent(t)}`)}>
              # {t}
            </Text>
          ))}
        </View>
        <View className="px-4 py-3 text-[16px] leading-relaxed">{p.content}</View>
        {p.kind === "buddy" && (
          <View className="mx-4 mb-3 flex rounded-xl bg-orange-50 p-3 text-center text-[13px]">
            <View className="flex-1">
              <View className="text-[12px] text-muted">运动</View>
              <View className="font-semibold">{p.buddySport}</View>
            </View>
            <View className="flex-1">
              <View className="text-[12px] text-muted">时间</View>
              <View className="font-semibold">{fmt(p.buddyTime, "MM-DD HH:mm")}</View>
            </View>
            <View className="flex-1">
              <View className="text-[12px] text-muted">人数</View>
              <View className="font-semibold">{p.buddyPeople}人</View>
            </View>
          </View>
        )}
        {p.images.length > 0 && (
          <Swiper className="h-[280px] bg-black" indicatorDots={p.images.length > 1}>
            {p.images.map((src, i) => (
              <SwiperItem key={i}>
                <Image src={assetUrl(src)} mode="aspectFill" className="h-full w-full" />
              </SwiperItem>
            ))}
          </Swiper>
        )}
        {p.location && <View className="px-4 pt-3 text-[14px]">📍 {p.location}</View>}
        {d.event && (
          <View className="mx-4 mt-3 flex items-center gap-3 rounded-xl bg-gray-50 p-2" onClick={() => go(`/package-event/pages/detail/index?id=${d.event!.id}`)}>
            <Img src={d.event.cover} className="h-10 w-14 rounded-lg" />
            <Text className="flex-1 truncate text-[13px]">关联赛事：{d.event.title}</Text>
          </View>
        )}
        <View className="mt-3 flex border-0 border-y border-solid border-line py-3 text-center text-[14px]">
          <Text className="flex-1 text-brand-500">♥ {compactNum(p.likes)}</Text>
          <Text className="flex-1">💬 {p.comments}</Text>
          <Text className="flex-1">☆ {p.favorites}</Text>
          <Text className="flex-1">↗ {p.shares}</Text>
        </View>
      </View>
      <View className="mt-2 bg-white px-4 py-3">
        <View className="flex items-center justify-between">
          <Text className="font-bold">全部评论（{d.comments.length}）</Text>
          <View className="flex gap-4 text-[13px]">
            <Text className={hot ? "font-semibold text-brand-500" : "text-muted"} onClick={() => setHot(true)}>
              最热
            </Text>
            <Text className={!hot ? "font-semibold text-brand-500" : "text-muted"} onClick={() => setHot(false)}>
              最新
            </Text>
          </View>
        </View>
        {comments.length === 0 ? (
          <View className="py-8 text-center text-[14px] text-muted">还没有评论，快来抢沙发～</View>
        ) : (
          comments.map(({ comment: c, author: a }) => (
            <View key={c.id} className="flex gap-3 border-0 border-b border-solid border-line py-3">
              <Avatar name={a.nickname} src={a.avatar} size={36} />
              <View className="min-w-0 flex-1">
                <View className="flex items-center gap-1.5 text-[13px] text-gray-600">
                  {a.nickname} <Badge tone="blue">Lv.{a.level}</Badge>
                </View>
                <View className="mt-0.5 text-[14px]">{c.content}</View>
                <View className="mt-1 text-[11px] text-muted">
                  {fromNow(c.createdAt)} · {c.city ?? "中国"}
                </View>
              </View>
              <Text className="text-[12px] text-muted">♡ {c.likes}</Text>
            </View>
          ))
        )}
      </View>
      <BottomBar className="flex px-2 text-[13px]">
        <View className="flex flex-1 items-center justify-center gap-1.5" onClick={() => guard() && setOpen(true)}>
          <Icon name="square-pen" size={19} /> 评论
        </View>
        <View
          className="flex flex-1 items-center justify-center gap-1.5"
          onClick={async () => {
            if (!guard()) return;
            const r = await api<{ liked: boolean; likes: number }>(`/posts/${id}/like`, { body: {} });
            setData({ ...d, liked: r.liked, post: { ...p, likes: r.likes } });
          }}
        >
          <Icon name="heart" size={19} color={d.liked ? "#fc2a74" : "#1f1f24"} /> {p.likes || "点赞"}
        </View>
        <View
          className="flex flex-1 items-center justify-center gap-1.5"
          onClick={async () => {
            if (!guard()) return;
            const r = await api<{ favorited: boolean; favorites: number }>(`/posts/${id}/favorite`, { body: {} });
            setData({ ...d, favorited: r.favorited, post: { ...p, favorites: r.favorites } });
            toast(r.favorited ? "已收藏" : "已取消收藏");
          }}
        >
          <Icon name="star" size={19} color={d.favorited ? "#f59e0b" : "#1f1f24"} /> {p.favorites || "收藏"}
        </View>
      </BottomBar>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="发表评论"
        footer={
          <Button
            className="w-full"
            disabled={!text.trim()}
            onClick={async () => {
              const r = await run(() => api(`/posts/${id}/comments`, { body: { content: text } }), { success: "评论成功" });
              if (r) {
                setText("");
                setOpen(false);
                reload();
              }
            }}
          >
            发送
          </Button>
        }
      >
        <TextArea value={text} onChange={setText} maxLength={300} placeholder="友善评论，文明发言～" />
      </Sheet>
    </View>
  );
}
