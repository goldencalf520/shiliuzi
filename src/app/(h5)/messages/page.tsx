import Link from "next/link";
import { ChevronRight, ClipboardList, Headphones, Megaphone, MessagesSquare, ShieldCheck, ShoppingBag, UserPlus2, ScanLine, FileCheck2 } from "lucide-react";
import { and, eq } from "drizzle-orm";
import { pageUser, getApprovedOrg } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { listMessages, unreadByCategory } from "@/server/services/messages";
import { NavBar } from "@/components/client";
import { MarkAllRead, MessageItem } from "@/components/message-client";
import { Mascot } from "@/components/mascot";
import { Empty, cn } from "@/components/ui";
import { UserTabBar } from "@/components/tabbar";
import { MESSAGE_CATEGORIES, type MessageCategory } from "@/shared/constants";

export const metadata = { title: "消息中心" };

const CATS: { key: MessageCategory; icon: React.ReactNode; sub: string; bg: string }[] = [
  { key: "event", icon: <Megaphone className="text-rose-500" />, sub: "重要赛事信息", bg: "bg-rose-50" },
  { key: "order", icon: <ShoppingBag className="text-orange-500" />, sub: "订单状态提醒", bg: "bg-orange-50" },
  { key: "community", icon: <MessagesSquare className="text-violet-500" />, sub: "评论@与回复", bg: "bg-violet-50" },
  { key: "system", icon: <ShieldCheck className="text-blue-500" />, sub: "平台公告规则", bg: "bg-blue-50" },
  { key: "service", icon: <Headphones className="text-emerald-500" />, sub: "在线咨询服务", bg: "bg-emerald-50" },
];

export default async function MessagesPage({ searchParams }: { searchParams: Promise<{ c?: string }> }) {
  const { c } = await searchParams;
  const user = await pageUser("/messages");
  const [list, unread, merchant, organizer] = await Promise.all([listMessages(user.id, c), unreadByCategory(user.id), getApprovedOrg(user.id, "merchant"), getApprovedOrg(user.id, "organizer")]);
  let work: { label: string; sub: string; n: number; href: string; icon: React.ReactNode }[] = [];
  if (merchant || organizer) {
    const db = await getDb();
    if (merchant) {
      work.push(
        { label: "新订单", sub: "待处理订单", n: await db.$count(s.orders, and(eq(s.orders.orgId, merchant.id), eq(s.orders.status, "paid"))), href: "/merchant/orders?status=paid", icon: <ClipboardList className="text-rose-500" /> },
        { label: "待核销", sub: "自提核销凭证", n: await db.$count(s.tickets, and(eq(s.tickets.orgId, merchant.id), eq(s.tickets.status, "unused"))), href: "/merchant/verify", icon: <ScanLine className="text-orange-500" /> },
      );
    }
    if (organizer) {
      work.push(
        { label: "新报名", sub: "等待审核报名", n: await db.$count(s.orders, and(eq(s.orders.orgId, organizer.id), eq(s.orders.auditStatus, "pending"), eq(s.orders.status, "paid"))), href: "/organizer/registrations?audit=pending", icon: <UserPlus2 className="text-violet-500" /> },
        { label: "赛事审核", sub: "待平台审核", n: await db.$count(s.events, and(eq(s.events.orgId, organizer.id), eq(s.events.status, "pending"))), href: "/organizer/events?tab=draft", icon: <FileCheck2 className="text-blue-500" /> },
      );
    }
    work = work.slice(0, 4);
  }
  return (
    <div className="pb-4">
      <div className="relative overflow-hidden bg-gradient-to-b from-brand-50 to-page px-4 pt-3 pb-2">
        <NavBar title="" tone="transparent" capsule={false} className="-mx-4 -mt-3 [&_button]:bg-transparent [&_button]:text-ink" />
        <h1 className="text-[26px] font-black">消息中心</h1>
        <p className="text-sm text-muted">不错过任何重要消息</p>
        <Mascot size={100} className="absolute top-4 right-4" />
      </div>
      <div className="space-y-3 px-3">
        <div className="grid grid-cols-5 gap-2">
          {CATS.map((x) => (
            <Link key={x.key} href={c === x.key ? "/messages" : `/messages?c=${x.key}`} className={cn("relative flex flex-col items-center rounded-2xl bg-white px-1 py-3 shadow-card ring-2", c === x.key ? "ring-brand-300" : "ring-transparent")}>
              <span className={cn("flex h-10 w-10 items-center justify-center rounded-xl", x.bg)}>{x.icon}</span>
              <span className="mt-1.5 text-[12px] font-semibold">{MESSAGE_CATEGORIES[x.key]}</span>
              <span className="text-[10px] text-muted">{x.sub}</span>
              {!!unread.byCategory[x.key] && <span className="absolute top-1 right-1 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{unread.byCategory[x.key]}</span>}
            </Link>
          ))}
        </div>
        <div className="rounded-card bg-white p-4 shadow-card">
          <div className="mb-1 flex items-center justify-between">
            <h3 className="font-bold">{c ? MESSAGE_CATEGORIES[c as MessageCategory] : "消息列表"}</h3>
            {unread.total > 0 && <MarkAllRead />}
          </div>
          {list.length === 0 ? (
            <Empty title="暂无消息" />
          ) : (
            <div className="divide-y divide-line">
              {list.map((m) => (
                <MessageItem key={m.id} m={{ id: m.id, title: m.title, content: m.content, link: m.link, pinned: m.pinned, read: !!m.readAt, category: m.category, createdAt: m.createdAt.toISOString() }} />
              ))}
            </div>
          )}
        </div>
        {work.length > 0 && (
          <div className="rounded-card bg-white p-4 shadow-card">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold">工作台消息</h3>
              <Link href={organizer ? "/organizer" : "/merchant"} className="flex items-center text-xs text-muted">
                进入工作台 <ChevronRight size={14} />
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-2">
              {work.map((w) => (
                <Link key={w.label} href={w.href} className="flex flex-col items-center rounded-xl bg-gray-50 py-3">
                  {w.icon}
                  <span className="mt-1 text-[20px] font-bold tabular-nums">{w.n}</span>
                  <span className="text-[12px] font-semibold">{w.label}</span>
                  <span className="text-[10px] text-muted">{w.sub}</span>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>
      <UserTabBar active="me" />
    </div>
  );
}
