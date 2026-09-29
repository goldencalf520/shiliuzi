"use client";

import { useState, type ReactNode } from "react";
import { Heart, Share2, Star } from "lucide-react";
import { api } from "@/lib/api";
import { Sheet, toast, useAction } from "./client";
import { cn } from "./ui";

export function FavoriteButton({ eventId, initial, loggedIn }: { eventId: number; initial: boolean; loggedIn: boolean }) {
  const [on, setOn] = useState(initial);
  const [run, pending] = useAction(() => api<{ favorited: boolean }>(`/events/${eventId}/favorite`, { body: {} }), { refresh: false });
  return (
    <button
      disabled={pending}
      onClick={async () => {
        if (!loggedIn) {
          window.location.href = `/login?next=/events/${eventId}`;
          return;
        }
        const r = await run();
        if (r) {
          setOn(r.favorited);
          toast(r.favorited ? "已收藏" : "已取消收藏", "success");
        }
      }}
      className="flex h-11 w-20 items-center justify-center gap-1 rounded-full border border-gray-200 text-[13px]"
    >
      <Star size={18} className={cn(on ? "fill-amber-400 text-amber-400" : "text-gray-600")} />
      {on ? "已收藏" : "收藏"}
    </button>
  );
}

export function ShareButton({ title, className, children }: { title: string; className?: string; children?: ReactNode }) {
  return (
    <button
      onClick={async () => {
        const url = window.location.href;
        try {
          if (navigator.share) await navigator.share({ title, url });
          else {
            await navigator.clipboard.writeText(`${title} ${url}`);
            toast("链接已复制，快去分享给好友吧", "success");
          }
        } catch {
          /* cancelled */
        }
      }}
      className={className ?? "flex h-11 w-20 items-center justify-center gap-1 rounded-full border border-gray-200 text-[13px]"}
    >
      {children ?? (
        <>
          <Share2 size={17} className="text-gray-600" />
          分享
        </>
      )}
    </button>
  );
}

export function InfoTiles({ tiles }: { tiles: { key: string; title: string; sub: string; icon: ReactNode; content: ReactNode }[] }) {
  const [open, setOpen] = useState<string | null>(null);
  const cur = tiles.find((t) => t.key === open);
  return (
    <>
      <div className="grid grid-cols-4 gap-1">
        {tiles.map((t) => (
          <button key={t.key} onClick={() => setOpen(t.key)} className="flex items-start gap-1.5 rounded-xl p-1.5 text-left active:bg-gray-50">
            <span className="mt-0.5 shrink-0 text-brand-500">{t.icon}</span>
            <span className="min-w-0">
              <span className="block text-[12px] font-semibold">{t.title}</span>
              <span className="line-clamp-2 block text-[10px] leading-tight text-muted">{t.sub}</span>
            </span>
          </button>
        ))}
      </div>
      <Sheet open={!!cur} onClose={() => setOpen(null)} title={cur?.title}>
        <div className="pb-6 text-[14px] leading-relaxed text-gray-700">{cur?.content}</div>
      </Sheet>
    </>
  );
}

export function LikeHeart({ on }: { on: boolean }) {
  return <Heart size={18} className={on ? "fill-brand-500 text-brand-500" : "text-gray-500"} />;
}
