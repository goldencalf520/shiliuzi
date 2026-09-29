import Link from "next/link";
import { BadgeCheck, ChevronRight, ClipboardList, FileBadge2, FileText, Headphones, LogOut, MapPin, MessageSquareText, Pencil, Settings, ShieldCheck, ShoppingBag, Ticket, TicketCheck, Undo2, UserRoundCog, Users } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { mySummary } from "@/server/services/users";
import { cartCount } from "@/server/services/mall";
import { Mascot } from "@/components/mascot";
import { Avatar, Badge, Card, LinkButton } from "@/components/ui";
import { UserTabBar } from "@/components/tabbar";
import { LogoutButton } from "@/components/me-client";
import { maskPhone } from "@/shared/format";
import { ORG_STATUS, type OrgStatus } from "@/shared/constants";

export const metadata = { title: "我的" };

export default async function MePage() {
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="min-h-dvh bg-brand-soft">
        <div className="flex flex-col items-center px-8 pt-24 text-center">
          <Mascot size={120} mood="wink" />
          <p className="mt-4 text-[18px] font-bold">登录后享受更多服务</p>
          <p className="mt-1 text-sm text-muted">报名赛事、管理电子票、领取票根福利</p>
          <LinkButton href="/login?next=/me" size="lg" className="mt-8 w-full">
            手机号登录 / 注册
          </LinkButton>
        </div>
        <UserTabBar active="me" />
      </div>
    );
  }
  const [sum, cart] = await Promise.all([mySummary(user.id), cartCount(user.id)]);
  const merchant = sum.orgs.find((o) => o.type === "merchant");
  const organizer = sum.orgs.find((o) => o.type === "organizer");

  return (
    <div className="pb-4">
      <div className="bg-brand-gradient px-4 pt-3 pb-20 text-white">
        <div className="flex justify-end gap-3">
          <Link href="/me/profile" aria-label="设置">
            <Settings size={22} />
          </Link>
          <Link href="/messages" aria-label="消息" className="relative">
            <MessageSquareText size={22} />
            {sum.unread > 0 && <span className="absolute -top-1 -right-1.5 min-w-4 rounded-full bg-white px-1 text-center text-[10px] leading-4 font-bold text-brand-500">{sum.unread}</span>}
          </Link>
        </div>
      </div>
      <div className="-mt-16 space-y-3 px-3">
        <Link href="/me/profile" className="flex items-center gap-3 rounded-card bg-white p-4 shadow-card">
          <Avatar src={user.avatar} size={64} className="ring-4 ring-brand-50" />
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[18px] font-bold">
              {user.nickname} <Pencil size={14} className="text-muted" />
            </p>
            <div className="mt-1 flex items-center gap-1.5">
              {user.realName ? (
                <Badge tone="brand">
                  <ShieldCheck size={11} /> 已实名认证
                </Badge>
              ) : (
                <Badge tone="gray">未实名</Badge>
              )}
              <Badge tone="orange">Lv.{user.level}</Badge>
            </div>
            <p className="mt-1 text-xs text-muted">📱 {maskPhone(user.phone)}</p>
          </div>
          <ChevronRight size={18} className="text-gray-300" />
        </Link>

        <div className="flex items-center gap-3 rounded-card bg-gradient-to-r from-brand-50 to-white p-4 shadow-card">
          <div className="flex-1">
            <p className="text-[16px] font-bold">爱我石榴籽 ❤️</p>
            <p className="text-xs text-muted">参与赛事，赢积分兑好礼！</p>
          </div>
          <Mascot size={52} mood="cheer" />
          <LinkButton href="/events" size="sm">
            去赚积分
          </LinkButton>
        </div>

        <Card className="grid grid-cols-4 divide-x divide-line py-4 text-center">
          {[
            { v: user.points, l: "石榴籽积分", href: "/me/coupons?tab=points" },
            { v: sum.coupons, l: "优惠券", href: "/me/coupons" },
            { v: sum.stubs, l: "票根", href: "/tickets" },
            { v: sum.favorites, l: "收藏", href: "/me/favorites" },
          ].map((x) => (
            <Link key={x.l} href={x.href}>
              <p className="text-[20px] font-bold tabular-nums">{x.v}</p>
              <p className="text-xs text-muted">{x.l}</p>
            </Link>
          ))}
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">我的票证</h3>
            <Link href="/tickets" className="flex items-center text-xs text-muted">
              全部票证 <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-4 text-center text-[13px]">
            {[
              { l: "报名", href: "/me/events?tab=reg", icon: <ClipboardList className="text-rose-500" /> },
              { l: "观赛票", href: "/me/events?tab=watch", icon: <Ticket className="text-sky-500" /> },
              { l: "电子票", href: "/tickets", icon: <TicketCheck className="text-orange-500" /> },
              { l: "成绩证书", href: "/me/events?tab=cert", icon: <FileBadge2 className="text-violet-500" /> },
            ].map((x) => (
              <Link key={x.l} href={x.href} className="flex flex-col items-center gap-1.5">
                {x.icon}
                {x.l}
              </Link>
            ))}
          </div>
        </Card>

        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-bold">我的订单</h3>
            <Link href="/me/orders" className="flex items-center text-xs text-muted">
              全部订单 <ChevronRight size={14} />
            </Link>
          </div>
          <div className="grid grid-cols-4 text-center text-[13px]">
            {[
              { l: "赛事订单", href: "/me/orders?kind=event", icon: <ClipboardList className="text-rose-500" /> },
              { l: "商城订单", href: "/me/orders?kind=mall", icon: <ShoppingBag className="text-orange-500" /> },
              { l: "购物车", href: "/cart", icon: <ShoppingBag className="text-emerald-500" />, badge: cart },
              { l: "退款售后", href: "/me/orders?status=refund", icon: <Undo2 className="text-blue-500" /> },
            ].map((x) => (
              <Link key={x.l} href={x.href} className="relative flex flex-col items-center gap-1.5">
                {x.icon}
                {x.l}
                {!!x.badge && <span className="absolute -top-1 left-1/2 ml-2 rounded-full bg-brand-500 px-1.5 text-[10px] text-white">{x.badge}</span>}
              </Link>
            ))}
          </div>
        </Card>

        <div className="grid grid-cols-2 gap-2.5">
          <Link href={merchant?.status === "approved" ? "/merchant" : "/join?type=merchant"} className="rounded-card bg-gradient-to-br from-sky-50 to-blue-100/60 p-3.5 shadow-card">
            <p className="flex items-center gap-1 font-bold text-blue-600">
              商家工作台 {merchant && merchant.status !== "approved" && <Badge tone="orange">{ORG_STATUS[merchant.status as OrgStatus]}</Badge>}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{merchant?.status === "approved" ? "商品管理、订单管理、扫码核销、数据中心" : "入驻成为合作商家，用票根拉新客"}</p>
          </Link>
          <Link href={organizer?.status === "approved" ? "/organizer" : "/join?type=organizer"} className="rounded-card bg-gradient-to-br from-brand-50 to-rose-100/60 p-3.5 shadow-card">
            <p className="flex items-center gap-1 font-bold text-brand-600">
              赛事方工作台 {organizer && organizer.status !== "approved" && <Badge tone="orange">{ORG_STATUS[organizer.status as OrgStatus]}</Badge>}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-muted">{organizer?.status === "approved" ? "赛事管理、报名审核、票务核销、数据中心" : "发布赛事，高效管理报名与票务"}</p>
          </Link>
        </div>
        {user.role === "admin" && (
          <Link href="/admin" className="flex items-center gap-3 rounded-card bg-gradient-to-r from-violet-500 to-indigo-500 p-4 text-white shadow-card">
            <UserRoundCog />
            <div className="flex-1">
              <p className="font-bold">平台管理后台</p>
              <p className="text-xs opacity-80">审核、运营、数据（建议在电脑上打开）</p>
            </div>
            <ChevronRight />
          </Link>
        )}

        <Card className="divide-y divide-line px-4">
          {[
            { l: "实名认证", href: "/me/verify", icon: <BadgeCheck size={19} className="text-emerald-500" />, v: user.realName ? "已认证" : "去认证" },
            { l: "报名人管理", href: "/me/participants", icon: <Users size={19} className="text-rose-500" /> },
            { l: "收货地址", href: "/me/addresses", icon: <MapPin size={19} className="text-orange-500" /> },
            { l: "客服与反馈", href: "tel:4008888888", icon: <Headphones size={19} className="text-blue-500" />, v: "400-888-8888" },
            { l: "用户协议与隐私", href: "/events/1/agreement?view=1", icon: <FileText size={19} className="text-teal-500" /> },
          ].map((x) => (
            <Link key={x.l} href={x.href} className="flex h-13 items-center gap-3 py-3.5 text-[14px]">
              {x.icon}
              {x.l}
              <span className="ml-auto text-xs text-muted">{x.v}</span>
              <ChevronRight size={16} className="text-gray-300" />
            </Link>
          ))}
          <LogoutButton>
            <LogOut size={19} className="text-gray-400" />
            退出登录
          </LogoutButton>
        </Card>
      </div>
      <UserTabBar active="me" cartCount={cart} />
    </div>
  );
}
