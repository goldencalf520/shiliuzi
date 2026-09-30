import Link from "next/link";
import { ChevronRight, CircleHelp, FilePlus2, History, LogOut, Star, Ticket } from "lucide-react";
import { LogoutButton } from "@/components/me-client";
import { eq } from "drizzle-orm";
import { getCurrentUser } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { listMyDemands } from "@/server/services/industry";
import { IndustryTabBar } from "@/components/tabbar";
import { Avatar, Badge, cn } from "@/components/ui";
import { fmt, maskPhone } from "@/shared/format";
import { DEMAND_KINDS, DEMAND_STATUS, type DemandKind, type DemandStatus } from "@/shared/industry";

export const metadata = { title: "我的" };

const STATUS_TONE: Record<DemandStatus, "orange" | "green" | "gray"> = { pending: "orange", contacted: "green", closed: "gray" };

export default async function IndustryMePage() {
  const user = await getCurrentUser();
  const db = await getDb();
  const [demands, favCount, viewCount] = user
    ? await Promise.all([listMyDemands(user.id), db.$count(s.indFavorites, eq(s.indFavorites.userId, user.id)), db.$count(s.indViews, eq(s.indViews.userId, user.id))])
    : [[], 0, 0];
  const published = demands.filter((d) => d.kind !== "correction");

  const menu = [
    { href: "/industry/publish", label: "发布需求 / 供应", icon: FilePlus2, color: "text-ind-500" },
    { href: "/industry/favorites", label: "我的收藏", icon: Star, color: "text-amber-500" },
    { href: "/industry/favorites?tab=history", label: "浏览历史", icon: History, color: "text-teal-500" },
    { href: "/ticketing", label: "票务平台（赛事票证与运动社区）", icon: Ticket, color: "text-brand-500" },
    { href: "/industry/about", label: "关于 / 帮助", icon: CircleHelp, color: "text-gray-500" },
  ];

  return (
    <div className="min-h-dvh bg-page">
      <header className="bg-ind-hero px-4 pt-8 pb-16 text-white">
        {user ? (
          <div className="flex items-center gap-3">
            <Avatar name={user.nickname} src={user.avatar} size={56} className="ring-2 ring-white/60" />
            <div className="min-w-0">
              <p className="truncate text-[19px] font-bold">{user.realName || user.nickname}</p>
              <p className="mt-0.5 text-[13px] text-white/80">{maskPhone(user.phone)}</p>
            </div>
          </div>
        ) : (
          <Link href="/login?next=/industry/me" className="flex items-center gap-3">
            <Avatar size={56} className="ring-2 ring-white/60" />
            <div>
              <p className="text-[19px] font-bold">登录 / 注册</p>
              <p className="mt-0.5 text-[13px] text-white/80">登录后可发布需求、收藏企业</p>
            </div>
            <ChevronRight className="ml-auto" />
          </Link>
        )}
      </header>

      <div className="relative -mt-11 space-y-3 px-3 pb-4">
        <div className="grid grid-cols-3 rounded-2xl bg-white py-4 shadow-card">
          {[
            ["我的发布", published.length, "#my-demands"],
            ["收藏", favCount, "/industry/favorites"],
            ["浏览", viewCount, "/industry/favorites?tab=history"],
          ].map(([k, v, href]) => (
            <Link key={k as string} href={href as string} className="text-center">
              <p className="text-[20px] font-bold tabular-nums">{v}</p>
              <p className="text-xs text-muted">{k}</p>
            </Link>
          ))}
        </div>

        <nav className="rounded-2xl bg-white px-4 shadow-card">
          {menu.map((m) => (
            <Link key={m.href} href={m.href} className="flex h-13 items-center gap-3 border-b border-line py-3.5 last:border-0">
              <m.icon size={20} className={m.color} />
              <span className="flex-1 text-[15px]">{m.label}</span>
              <ChevronRight size={16} className="text-gray-300" />
            </Link>
          ))}
          {user && (
            <LogoutButton to="/" className="flex w-full items-center gap-3 border-t border-line py-3.5 text-left text-[15px] text-red-500">
              <LogOut size={20} />
              退出登录
            </LogoutButton>
          )}
        </nav>

        {user && (
          <section id="my-demands" className="scroll-mt-4 rounded-2xl bg-white p-4 shadow-card">
            <h2 className="mb-1 text-[16px] font-bold">我的发布与对接</h2>
            {demands.length === 0 ? (
              <p className="py-6 text-center text-sm text-muted">还没有发布过需求</p>
            ) : (
              <div className="divide-y divide-line">
                {demands.map((d) => (
                  <div key={d.id} className="py-3">
                    <div className="flex items-center gap-2">
                      <Badge tone={d.kind === "buy" ? "blue" : d.kind === "supply" ? "green" : "purple"}>{DEMAND_KINDS[d.kind as DemandKind]}</Badge>
                      <span className="text-xs text-muted tabular-nums">{d.no}</span>
                      <Badge tone={STATUS_TONE[d.status as DemandStatus]} className="ml-auto">
                        {DEMAND_STATUS[d.status as DemandStatus]}
                      </Badge>
                    </div>
                    <p className="mt-2 text-[14px] leading-relaxed">{d.description}</p>
                    {(d.region || d.companyName) && <p className="mt-1 text-xs text-gray-500">{[d.region, d.companyName].filter(Boolean).join(" · ")}</p>}
                    {d.adminNote && <p className={cn("mt-2 rounded-lg bg-ind-50 px-3 py-2 text-xs leading-relaxed text-ind-700")}>平台回复：{d.adminNote}</p>}
                    <p className="mt-1.5 text-[11px] text-gray-400">{fmt(d.createdAt, "YYYY-MM-DD HH:mm")}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}
      </div>
      <IndustryTabBar active="me" />
    </div>
  );
}
