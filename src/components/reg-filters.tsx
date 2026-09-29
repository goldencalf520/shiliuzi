"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { useState } from "react";

export function RegFilters({ events, ticketTypes }: { events: { id: number; title: string }[]; ticketTypes: { id: number; name: string; eventId: number }[] }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get("q") ?? "");
  const set = (k: string, v: string) => {
    const n = new URLSearchParams(sp.toString());
    if (v) n.set(k, v);
    else n.delete(k);
    if (k === "eventId") n.delete("tt");
    router.replace(`${path}?${n}`, { scroll: false });
  };
  const eventId = sp.get("eventId") ?? "";
  const cls = "h-9 min-w-0 rounded-lg border border-gray-200 bg-white px-2 text-[12px]";
  return (
    <div className="mt-2 space-y-2">
      <div className="grid grid-cols-3 gap-2">
        <select className={cls} value={sp.get("audit") ?? ""} onChange={(e) => set("audit", e.target.value)}>
          <option value="">审核状态</option>
          <option value="pending">待审核</option>
          <option value="approved">已通过</option>
          <option value="rejected">已驳回</option>
          <option value="none">无需审核</option>
        </select>
        <select className={cls} value={eventId} onChange={(e) => set("eventId", e.target.value)}>
          <option value="">全部赛事</option>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </select>
        <select className={cls} value={sp.get("tt") ?? ""} onChange={(e) => set("tt", e.target.value)}>
          <option value="">票种或组别</option>
          {ticketTypes
            .filter((t) => !eventId || t.eventId === Number(eventId))
            .map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
        </select>
      </div>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          set("q", q.trim());
        }}
        className="flex h-9 items-center gap-2 rounded-lg border border-gray-200 bg-white px-3"
      >
        <Search size={14} className="text-gray-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="搜索姓名 / 队名 / 订单号" className="flex-1 text-[13px]" />
        <select className="text-[12px] text-muted" value={sp.get("status") ?? ""} onChange={(e) => set("status", e.target.value)}>
          <option value="">全部订单</option>
          <option value="paid">已支付</option>
          <option value="refunding">退款中</option>
          <option value="refunded">已退款</option>
        </select>
      </form>
    </div>
  );
}
