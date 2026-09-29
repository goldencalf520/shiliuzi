import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock, Heart, MapPin, MessageCircle, Share2, Star, Users } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { getPost } from "@/server/services/community";
import { NavBar } from "@/components/client";
import { CommentSort, FollowButton, Gallery, PostActions } from "@/components/community";
import { Avatar, Badge, Img } from "@/components/ui";
import { compactNum, fmt, fromNow } from "@/shared/format";

export const metadata = { title: "内容详情" };

export default async function PostPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await getCurrentUser();
  const d = Number.isInteger(id) ? await getPost(id, user?.id) : null;
  if (!d) notFound();
  const { post: p, author, comments, event } = d;
  const byNew = [...comments].sort((a, b) => b.comment.createdAt.getTime() - a.comment.createdAt.getTime());
  const renderComments = (list: typeof comments) =>
    list.length === 0 ? (
      <p className="py-8 text-center text-sm text-muted">还没有评论，快来抢沙发～</p>
    ) : (
      <div className="divide-y divide-line">
        {list.map(({ comment: c, author: a }) => (
          <div key={c.id} className="flex gap-3 py-3">
            <Avatar name={a.nickname} src={a.avatar} size={36} />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[13px] text-gray-600">
                {a.nickname} <Badge tone="blue">Lv.{a.level}</Badge>
              </p>
              <p className="mt-0.5 text-[14px]">{c.content}</p>
              <p className="mt-1 text-[11px] text-muted">
                {fromNow(c.createdAt)} · {c.city ?? "中国"}
              </p>
            </div>
            <span className="flex flex-col items-center text-xs text-muted">
              <Heart size={16} />
              {c.likes}
            </span>
          </div>
        ))}
      </div>
    );
  return (
    <div className="pb-20">
      <NavBar title="内容详情" />
      <div className="bg-white">
        <div className="flex items-center gap-3 px-4 py-3">
          <Avatar name={author.nickname} src={author.avatar} size={44} />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 font-semibold">
              {author.nickname} <Badge tone="purple">Lv.{author.level}</Badge>
            </p>
            <p className="text-xs text-muted">
              {fromNow(p.createdAt)}
              {p.topics[0] && ` · 来自 ${p.topics[0]}兴趣圈`}
            </p>
          </div>
          {user?.id !== author.id && <FollowButton authorId={author.id} initial={d.following} loggedIn={!!user} />}
        </div>
        <div className="flex flex-wrap gap-2 px-4">
          {p.topics.map((t) => (
            <Link key={t} href={`/community?topic=${encodeURIComponent(t)}`} className="rounded-lg bg-brand-50 px-2 py-1 text-[13px] text-brand-500">
              # {t}
            </Link>
          ))}
        </div>
        <p className="px-4 py-3 text-[16px] leading-relaxed whitespace-pre-line">{p.content}</p>
        {p.kind === "buddy" && (
          <div className="mx-4 mb-3 grid grid-cols-3 gap-2 rounded-xl bg-orange-50 p-3 text-center text-[13px]">
            <div>
              <p className="text-xs text-muted">运动</p>
              <p className="font-semibold">{p.buddySport}</p>
            </div>
            <div>
              <p className="text-xs text-muted">
                <Clock size={11} className="inline" /> 时间
              </p>
              <p className="font-semibold">{fmt(p.buddyTime, "MM-DD HH:mm")}</p>
            </div>
            <div>
              <p className="text-xs text-muted">
                <Users size={11} className="inline" /> 人数
              </p>
              <p className="font-semibold">{p.buddyPeople}人</p>
            </div>
          </div>
        )}
        {p.images.length > 0 && <Gallery images={p.images} badge={p.eventId ? "热血时刻" : undefined} />}
        {p.location && (
          <p className="flex items-center gap-1 px-4 pt-3 text-[14px]">
            <MapPin size={16} className="text-brand-500" /> {p.location} <ChevronRight size={14} className="text-gray-300" />
          </p>
        )}
        {event && (
          <Link href={`/events/${event.id}`} className="mx-4 mt-3 flex items-center gap-3 rounded-xl bg-gray-50 p-2">
            <Img src={event.cover} className="h-10 w-14 rounded-lg" />
            <span className="flex-1 truncate text-[13px]">关联赛事：{event.title}</span>
            <ChevronRight size={14} className="text-gray-300" />
          </Link>
        )}
        <div className="mt-3 grid grid-cols-4 border-y border-line py-3 text-center text-[14px]">
          <span className="flex items-center justify-center gap-1.5 text-brand-500">
            <Heart size={18} className="fill-brand-500" /> {compactNum(p.likes)}
          </span>
          <span className="flex items-center justify-center gap-1.5">
            <MessageCircle size={18} /> {p.comments}
          </span>
          <span className="flex items-center justify-center gap-1.5">
            <Star size={18} /> {p.favorites}
          </span>
          <span className="flex items-center justify-center gap-1.5">
            <Share2 size={18} /> {p.shares}
          </span>
        </div>
      </div>
      <div className="mt-2 bg-white px-4 py-3">
        <div className="flex flex-wrap items-center justify-between">
          <h3 className="font-bold">全部评论（{comments.length}）</h3>
          <CommentSort>{[renderComments(comments), renderComments(byNew)]}</CommentSort>
        </div>
      </div>
      <PostActions
        postId={p.id}
        liked={d.liked}
        likes={p.likes}
        favorited={d.favorited}
        favorites={p.favorites}
        comments={p.comments}
        shares={p.shares}
        loggedIn={!!user}
      />
    </div>
  );
}
