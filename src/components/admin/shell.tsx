"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { BarChart3, Building2, ClipboardList, ExternalLink, Factory, Handshake, MapPinned, LayoutDashboard, LogOut, Menu, MessageSquareWarning, ScanLine, Settings2, Trophy, Users, X } from "lucide-react";
import { api } from "@/lib/api";
import { Mascot } from "../mascot";
import { cn } from "../ui";

const NAV = [
  { href: "/admin", label: "数据概览", icon: LayoutDashboard },
  { href: "/admin/events", label: "赛事审核与管理", icon: Trophy, badge: "events" },
  { href: "/admin/orgs", label: "入驻审核（商家/赛事方）", icon: Building2, badge: "orgs" },
  { href: "/admin/orders", label: "订单与退款", icon: ClipboardList, badge: "orders" },
  { href: "/admin/users", label: "用户管理", icon: Users },
  { href: "/admin/posts", label: "社区内容审核", icon: MessageSquareWarning },
  { href: "/admin/verifications", label: "核销记录", icon: ScanLine },
  { href: "/admin/ops", label: "运营配置", icon: Settings2 },
  { href: "/admin/industry", label: "产业对接需求", icon: Handshake, badge: "demands" },
  { href: "/admin/industry/companies", label: "产业企业库", icon: Factory },
  { href: "/admin/industry/regions", label: "产业地区", icon: MapPinned },
] as const;

const isActive = (href: string, path: string) =>
  href === "/admin" || href === "/admin/industry" ? path === href : path.startsWith(href);

export function AdminShell({ user, badges, children }: { user: { nickname: string; phone: string }; badges: Record<string, number>; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const nav = (
    <nav className="space-y-1 p-3">
      {NAV.map((n) => {
        const on = isActive(n.href, path);
        const b = "badge" in n ? badges[n.badge] : 0;
        return (
          <Link key={n.href} href={n.href} onClick={() => setOpen(false)} className={cn("flex h-10 items-center gap-3 rounded-lg px-3 text-[14px]", on ? "bg-brand-500 text-white" : "text-gray-300 hover:bg-white/10")}>
            <n.icon size={18} />
            <span className="flex-1 truncate">{n.label}</span>
            {!!b && <span className={cn("rounded-full px-1.5 text-[11px]", on ? "bg-white text-brand-500" : "bg-brand-500 text-white")}>{b}</span>}
          </Link>
        );
      })}
    </nav>
  );
  return (
    <div className="min-h-dvh bg-[#f3f4f8] text-ink">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-60 flex-col bg-[#1d1a2b] lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-white/10 px-5">
          <Mascot size={34} />
          <div>
            <p className="font-black text-white">爱我石榴籽</p>
            <p className="text-[11px] text-gray-400">平台管理后台</p>
          </div>
        </div>
        {nav}
        <div className="mt-auto border-t border-white/10 p-4 text-xs text-gray-400">
          <Link href="/" className="flex items-center gap-1 hover:text-white">
            <ExternalLink size={13} /> 打开网站首页
          </Link>
        </div>
      </aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/40" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-[#1d1a2b]">
            <div className="flex h-14 items-center justify-between px-4 text-white">
              <span className="font-bold">石榴籽后台</span>
              <button onClick={() => setOpen(false)}>
                <X />
              </button>
            </div>
            {nav}
          </aside>
        </div>
      )}
      <div className="lg:pl-60">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-gray-200 bg-white/90 px-4 backdrop-blur lg:px-8">
          <button className="lg:hidden" onClick={() => setOpen(true)} aria-label="菜单">
            <Menu />
          </button>
          <p className="flex items-center gap-2 text-[15px] font-semibold">
            <BarChart3 size={18} className="text-brand-500" /> {NAV.find((n) => isActive(n.href, path))?.label}
          </p>
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span className="hidden text-muted sm:inline">
              {user.nickname} · {user.phone.slice(0, 3)}****{user.phone.slice(-4)}
            </span>
            <button
              onClick={async () => {
                await api("/auth/logout", { body: {} });
                router.replace("/login?next=/admin");
              }}
              className="flex items-center gap-1 rounded-lg border border-gray-200 px-3 py-1.5 text-gray-600 hover:bg-gray-50"
            >
              <LogOut size={14} /> 退出
            </button>
          </div>
        </header>
        <main className="p-4 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
