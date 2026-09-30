import Link from "next/link";
import { BarChart3, ClipboardList, House, Star, LayoutDashboard, MessageCircle, Package, ScanLine, ShoppingBag, Trophy, User, UsersRound } from "lucide-react";
import { cn } from "./ui";

type Item = { key: string; href: string; label: string; icon: React.ComponentType<{ size?: number; strokeWidth?: number; className?: string }>; badge?: number };

const ACTIVE_TEXT = { brand: "text-brand-500", blue: "text-sky-brand", ind: "text-ind-500" } as const;

function Bar({ items, active, tone }: { items: Item[]; active: string; tone: keyof typeof ACTIVE_TEXT }) {
  return (
    <>
      <div className="h-[68px]" />
      <nav
        className="safe-bottom fixed bottom-0 left-1/2 z-40 grid w-full max-w-[480px] -translate-x-1/2 border-t border-line bg-white/95 pt-1.5 backdrop-blur"
        style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}
      >
        {items.map((it) => {
          const on = it.key === active;
          const Icon = it.icon;
          return (
            <Link key={it.key} href={it.href} className="relative flex flex-col items-center gap-0.5 py-0.5">
              <Icon size={23} strokeWidth={on ? 2.3 : 1.7} className={on ? ACTIVE_TEXT[tone] : "text-gray-500"} />
              <span className={cn("text-[11px]", on ? cn("font-semibold", ACTIVE_TEXT[tone]) : "text-gray-500")}>{it.label}</span>
              {!!it.badge && (
                <span className="absolute top-0 left-1/2 ml-2 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{it.badge > 99 ? "99+" : it.badge}</span>
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );
}

export function UserTabBar({ active, cartCount }: { active: "home" | "events" | "community" | "mall" | "me"; cartCount?: number }) {
  return (
    <Bar
      tone="brand"
      active={active}
      items={[
        { key: "home", href: "/ticketing", label: "首页", icon: House },
        { key: "events", href: "/events", label: "赛事", icon: Trophy },
        { key: "community", href: "/community", label: "社区", icon: MessageCircle },
        { key: "mall", href: "/mall", label: "商城", icon: ShoppingBag, badge: cartCount },
        { key: "me", href: "/me", label: "我的", icon: User },
      ]}
    />
  );
}

export function OrganizerTabBar({ active, pending }: { active: "home" | "events" | "registrations" | "data" | "me"; pending?: number }) {
  return (
    <Bar
      tone="blue"
      active={active}
      items={[
        { key: "home", href: "/organizer", label: "工作台", icon: LayoutDashboard },
        { key: "events", href: "/organizer/events", label: "赛事", icon: Trophy },
        { key: "registrations", href: "/organizer/registrations", label: "报名", icon: UsersRound, badge: pending },
        { key: "data", href: "/organizer/data", label: "数据", icon: BarChart3 },
        { key: "me", href: "/me", label: "我的", icon: User },
      ]}
    />
  );
}

export function MerchantTabBar({ active }: { active: "home" | "products" | "orders" | "verify" | "me" }) {
  return (
    <Bar
      tone="brand"
      active={active}
      items={[
        { key: "home", href: "/merchant", label: "工作台", icon: LayoutDashboard },
        { key: "products", href: "/merchant/products", label: "商品", icon: Package },
        { key: "orders", href: "/merchant/orders", label: "订单", icon: ClipboardList },
        { key: "verify", href: "/merchant/verify", label: "核销", icon: ScanLine },
        { key: "me", href: "/me", label: "我的", icon: User },
      ]}
    />
  );
}

/** 全国产业资源对接平台 */
export function IndustryTabBar({ active }: { active: "home" | "favorites" | "me" }) {
  return (
    <Bar
      tone="ind"
      active={active}
      items={[
        { key: "home", href: "/", label: "首页", icon: House },
        { key: "favorites", href: "/industry/favorites", label: "收藏", icon: Star },
        { key: "me", href: "/industry/me", label: "我的", icon: User },
      ]}
    />
  );
}
