"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Heart, Images, MessageCircle, Play, Send, Share2, SquarePen, Star, UserPlus } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Sheet, TextArea, toast, useAction } from "./client";
import { Avatar, Img, cn } from "./ui";
import { compactNum } from "@/shared/format";

export interface FeedCard {
  id: number;
  content: string;
  images: string[];
  isVideo: boolean;
  topics: string[];
  likes: number;
  views: number;
  liked: boolean;
  author: { id: number; nickname: string; avatar: string | null; level: number };
}

export function FeedCardView({ p, loggedIn }: { p: FeedCard; loggedIn: boolean }) {
  const [liked, setLiked] = useState(p.liked);
  const [likes, setLikes] = useState(p.likes);
  return (
    <div className="mb-2 break-inside-avoid overflow-hidden rounded-2xl bg-white shadow-card">
      <Link href={`/community/${p.id}`} className="block">
        {p.images[0] && (
          <div className="relative">
            <Img src={p.images[0]} className="max-h-[260px] min-h-[120px] w-full" />
            {p.isVideo ? (
              <>
                <span className="absolute top-2 right-2 flex h-6 w-6 items-center justify-center rounded-full bg-black/40 text-white">
                  <Play size={12} fill="white" />
                </span>
                <span className="absolute bottom-1.5 right-2 flex items-center gap-0.5 text-[11px] text-white drop-shadow">
                  <Play size={10} fill="white" /> {compactNum(p.views)}
                </span>
              </>
            ) : (
              p.images.length > 1 && (
                <span className="absolute top-2 right-2 flex items-center gap-0.5 rounded-full bg-black/40 px-1.5 py-0.5 text-[10px] text-white">
                  <Images size={10} /> {p.images.length}
                </span>
              )
            )}
          </div>
        )}
        <div className="px-2.5 pt-2">
          <p className="line-clamp-2 text-[13px] leading-snug font-medium">{p.content}</p>
          {p.topics[0] && <span className="mt-1 inline-block rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-500">#{p.topics[0]}</span>}
        </div>
      </Link>
      <div className="flex items-center gap-1.5 px-2.5 pt-1.5 pb-2.5">
        <Avatar name={p.author.nickname} src={p.author.avatar} size={20} />
        <span className="min-w-0 flex-1 truncate text-[11px] text-gray-500">{p.author.nickname}</span>
        <button
          onClick={async () => {
            if (!loggedIn) return (window.location.href = "/login?next=/community");
            const prev = liked;
            setLiked(!prev);
            setLikes((n) => n + (prev ? -1 : 1));
            try {
              const r = await api<{ liked: boolean; likes: number }>(`/posts/${p.id}/like`, { body: {} });
              setLiked(r.liked);
              setLikes(r.likes);
            } catch {
              setLiked(prev);
              setLikes(p.likes);
            }
          }}
          className="flex items-center gap-0.5 text-[11px] text-gray-500"
        >
          <Heart size={14} className={liked ? "fill-brand-500 text-brand-500" : ""} /> {likes}
        </button>
      </div>
    </div>
  );
}

export function PostActions({
  postId,
  liked: l0,
  likes: n0,
  favorited: f0,
  favorites: fn0,
  comments,
  shares,
  loggedIn,
}: {
  postId: number;
  liked: boolean;
  likes: number;
  favorited: boolean;
  favorites: number;
  comments: number;
  shares: number;
  loggedIn: boolean;
}) {
  const router = useRouter();
  const [liked, setLiked] = useState(l0);
  const [likes, setLikes] = useState(n0);
  const [fav, setFav] = useState(f0);
  const [favs, setFavs] = useState(fn0);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const guard = () => {
    if (!loggedIn) {
      router.push(`/login?next=/community/${postId}`);
      return false;
    }
    return true;
  };
  const [send, sending] = useAction(() => api(`/posts/${postId}/comments`, { body: { content: text } }), { success: "评论成功" });
  const share = async () => {
    try {
      if (navigator.share) await navigator.share({ title: "石榴籽社区", url: location.href });
      else {
        await navigator.clipboard.writeText(location.href);
        toast("链接已复制", "success");
      }
      api(`/posts/${postId}/share`, { body: {} }).catch(() => {});
    } catch {
      /* cancelled */
    }
  };
  return (
    <>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 grid w-full max-w-[480px] -translate-x-1/2 grid-cols-4 border-t border-line bg-white pt-2 text-[13px]">
        <button onClick={() => guard() && setOpen(true)} className="flex items-center justify-center gap-1.5">
          <SquarePen size={19} /> 评论 {comments > 0 && comments}
        </button>
        <button
          onClick={async () => {
            if (!guard()) return;
            const r = await api<{ liked: boolean; likes: number }>(`/posts/${postId}/like`, { body: {} });
            setLiked(r.liked);
            setLikes(r.likes);
          }}
          className="flex items-center justify-center gap-1.5"
        >
          <Heart size={19} className={liked ? "fill-brand-500 text-brand-500" : ""} /> {likes || "点赞"}
        </button>
        <button
          onClick={async () => {
            if (!guard()) return;
            const r = await api<{ favorited: boolean; favorites: number }>(`/posts/${postId}/favorite`, { body: {} });
            setFav(r.favorited);
            setFavs(r.favorites);
            toast(r.favorited ? "已收藏" : "已取消收藏");
          }}
          className="flex items-center justify-center gap-1.5"
        >
          <Star size={19} className={fav ? "fill-amber-400 text-amber-400" : ""} /> {favs || "收藏"}
        </button>
        <button onClick={share} className="flex items-center justify-center gap-1.5">
          <Share2 size={19} /> {shares || "转发"}
        </button>
      </div>
      <Sheet open={open} onClose={() => setOpen(false)} title="发表评论">
        <TextArea value={text} onChange={(e) => setText(e.target.value)} maxLength={300} placeholder="友善评论，文明发言～" autoFocus />
        <Button
          className="mt-3 mb-2 w-full"
          loading={sending}
          disabled={!text.trim()}
          onClick={async () => {
            if (await send()) {
              setText("");
              setOpen(false);
            }
          }}
        >
          <Send size={16} /> 发送
        </Button>
      </Sheet>
    </>
  );
}

export function FollowButton({ authorId, initial, loggedIn }: { authorId: number; initial: boolean; loggedIn: boolean }) {
  const router = useRouter();
  const [on, setOn] = useState(initial);
  const [run, pending] = useAction(() => api<{ following: boolean }>(`/users/${authorId}/follow`, { body: {} }), { refresh: false });
  return (
    <button
      disabled={pending}
      onClick={async () => {
        if (!loggedIn) return router.push("/login");
        const r = await run();
        if (r) setOn(r.following);
      }}
      className={cn("flex h-8 items-center gap-1 rounded-full px-4 text-[13px]", on ? "bg-gray-100 text-gray-500" : "border border-brand-400 text-brand-500")}
    >
      {!on && <UserPlus size={14} />}
      {on ? "已关注" : "关注"}
    </button>
  );
}

export function CommentSort({ children }: { children: [React.ReactNode, React.ReactNode] }) {
  const [hot, setHot] = useState(true);
  return (
    <>
      <div className="flex gap-4 text-[13px]">
        <button onClick={() => setHot(true)} className={hot ? "font-semibold text-brand-500" : "text-muted"}>
          最热
        </button>
        <button onClick={() => setHot(false)} className={!hot ? "font-semibold text-brand-500" : "text-muted"}>
          最新
        </button>
      </div>
      <div className="w-full basis-full">{hot ? children[0] : children[1]}</div>
    </>
  );
}

export function Gallery({ images, badge }: { images: string[]; badge?: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="relative bg-black">
      <div className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto" onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
        {images.map((src, k) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={k} src={src} alt="" className="aspect-[4/3] w-full shrink-0 snap-center object-cover" />
        ))}
      </div>
      {badge && <span className="absolute bottom-3 left-3 rounded-full bg-brand-500/90 px-3 py-1 text-sm font-bold text-white">{badge}</span>}
      {images.length > 1 && (
        <span className="absolute right-3 bottom-3 rounded-full bg-black/50 px-2 py-0.5 text-xs text-white">
          {i + 1}/{images.length}
        </span>
      )}
    </div>
  );
}

export function CommentIcon() {
  return <MessageCircle size={18} />;
}
