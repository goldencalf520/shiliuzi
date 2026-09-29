"use client";

import { useRouter } from "next/navigation";
import { CheckCheck, Headphones, Megaphone, MessagesSquare, ShieldCheck, ShoppingBag } from "lucide-react";
import { api } from "@/lib/api";
import { useAction } from "./client";
import { Badge, cn } from "./ui";
import { fromNow } from "@/shared/format";

const ICON: Record<string, React.ReactNode> = {
  event: <Megaphone size={20} className="text-rose-500" />,
  order: <ShoppingBag size={20} className="text-orange-500" />,
  community: <MessagesSquare size={20} className="text-violet-500" />,
  system: <ShieldCheck size={20} className="text-blue-500" />,
  service: <Headphones size={20} className="text-emerald-500" />,
};
const BG: Record<string, string> = { event: "bg-rose-50", order: "bg-orange-50", community: "bg-violet-50", system: "bg-blue-50", service: "bg-emerald-50" };

export function MarkAllRead() {
  const [run, pending] = useAction(() => api("/messages/read", { body: {} }), { success: "已全部标为已读" });
  return (
    <button disabled={pending} onClick={() => run()} className="flex items-center gap-1 text-xs text-blue-500">
      <CheckCheck size={14} /> 全部已读
    </button>
  );
}

export function MessageItem({ m }: { m: { id: number; title: string; content: string; link: string | null; pinned: boolean; read: boolean; category: string; createdAt: string } }) {
  const router = useRouter();
  return (
    <button
      className="flex w-full items-start gap-3 py-3 text-left"
      onClick={async () => {
        if (!m.read) await api("/messages/read", { body: { ids: [m.id] } }).catch(() => {});
        if (m.link) router.push(m.link);
        else router.refresh();
      }}
    >
      <span className={cn("flex h-11 w-11 shrink-0 items-center justify-center rounded-full", BG[m.category])}>{ICON[m.category]}</span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-1.5">
          <span className={cn("truncate text-[14px]", m.read ? "text-gray-600" : "font-semibold")}>{m.title}</span>
          {m.pinned && <Badge tone="brand">置顶</Badge>}
          <span className="ml-auto shrink-0 text-[11px] text-muted">{fromNow(m.createdAt)}</span>
        </span>
        <span className="mt-0.5 line-clamp-1 block text-[12px] text-muted">{m.content}</span>
      </span>
      {!m.read && <span className="mt-5 h-2 w-2 shrink-0 rounded-full bg-brand-500" />}
    </button>
  );
}
