import Link from "next/link";
import { BarChart3, Box, ChevronRight, ClipboardList, Headphones, Paintbrush, Package, ScanLine, ShieldCheck, Siren, Ticket, Wallet } from "lucide-react";
import { pageOrg } from "@/server/auth";
import { merchantDashboard } from "@/server/services/merchant";
import { Capsule } from "@/components/client";
import { CopyText } from "@/components/order-client";
import { AreaChart } from "@/components/chart";
import { Mascot } from "@/components/mascot";
import { Delta, cn } from "@/components/ui";
import { MerchantTabBar } from "@/components/tabbar";
import { fmt, yuan } from "@/shared/format";

export const metadata = { title: "商家工作台" };

export default async function MerchantHome() {
  const { org } = await pageOrg("merchant", "/merchant");
  const d = await merchantDashboard(org.id);
  const aov = d.week.orders ? Math.round(d.week.revenue / d.week.orders) : 0;
  const lastAov = d.lastWeek.orders ? Math.round(d.lastWeek.revenue / d.lastWeek.orders) : 0;
  return (
    <div className="pb-4">
      <div className="relative overflow-hidden bg-brand-gradient px-4 pt-2 pb-20 text-white">
        <div className="flex h-10 items-center justify-between">
          <h1 className="text-[22px] font-black">商家工作台</h1>
          <Capsule dark />
        </div>
        <div className="mt-3 flex items-center gap-3">
          <span className="flex h-14 w-14 items-center justify-center rounded-full bg-white">
            <Mascot size={50} />
          </span>
          <div className="min-w-0">
            <p className="flex flex-wrap items-center gap-1.5 pr-16 text-[18px] font-bold">
              {org.name} {org.kind === "brand" && <span className="rounded bg-amber-300 px-1.5 text-[10px] text-amber-900">品牌合作伙伴</span>}
            </p>
            <p className="text-xs opacity-90">
              合作编码：<CopyText text={org.partnerCode ?? "—"} />
            </p>
          </div>
        </div>
        <Mascot size={110} className="absolute top-12 -right-4 opacity-95" mood="cheer" />
      </div>
      <div className="relative z-10 -mt-14 space-y-3 px-3">
        <div className="rounded-card bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <h3 className="font-bold">
              今日数据 <span className="ml-1 text-xs font-normal text-muted">数据截至 {fmt(new Date(), "MM-DD HH:mm")}</span>
            </h3>
          </div>
          <div className="mt-3 grid grid-cols-5 text-center">
            {[
              { icon: <Wallet className="text-rose-500" size={18} />, v: `¥${yuan(d.today.revenue, 0)}`, l: "今日营收", sub: <Delta now={d.today.revenue} prev={d.yesterday.revenue} pct />, href: "/merchant/orders" },
              { icon: <Ticket className="text-orange-500" size={18} />, v: d.toVerify, l: "待核销", sub: <span>自提凭证</span>, href: "/merchant/verify" },
              { icon: <Box className="text-blue-500" size={18} />, v: d.toShip, l: "待发货", sub: <span>快递订单</span>, href: "/merchant/orders?status=toship" },
              { icon: <ShieldCheck className="text-violet-500" size={18} />, v: d.afterSale, l: "售后中", sub: <span>退款申请</span>, href: "/merchant/orders?status=refunding" },
              { icon: <Siren className="text-rose-400" size={18} />, v: d.lowStock, l: "库存预警", sub: <span>去处理 ›</span>, href: "/merchant/products?low=1" },
            ].map((x) => (
              <Link key={x.l} href={x.href} className="flex flex-col items-center">
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-50">{x.icon}</span>
                <span className="mt-1 text-[15px] font-bold tabular-nums">{x.v}</span>
                <span className="text-[11px] text-muted">{x.l}</span>
                <span className="text-[10px] text-muted">{x.sub}</span>
              </Link>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-3 gap-y-4 rounded-card bg-white p-4 shadow-card">
          {[
            { l: "商品管理", href: "/merchant/products", icon: <Package className="text-white" />, bg: "bg-brand-400" },
            { l: "订单管理", href: "/merchant/orders", icon: <ClipboardList className="text-white" />, bg: "bg-orange-400" },
            { l: "票根福利", href: "/merchant/perks", icon: <Ticket className="text-white" />, bg: "bg-blue-500" },
            { l: "扫码核销", href: "/merchant/verify", icon: <ScanLine className="text-white" />, bg: "bg-violet-500" },
            { l: "数据报表", href: "#trend", icon: <BarChart3 className="text-white" />, bg: "bg-emerald-500" },
            { l: "客服中心", href: "tel:4008888888", icon: <Headphones className="text-white" />, bg: "bg-sky-400" },
          ].map((x) => (
            <Link key={x.l} href={x.href} className="flex flex-col items-center gap-1.5 text-[13px]">
              <span className={cn("flex h-12 w-12 items-center justify-center rounded-2xl shadow-sm", x.bg)}>{x.icon}</span>
              {x.l}
            </Link>
          ))}
        </div>

        <div id="trend" className="rounded-card bg-white p-4 shadow-card">
          <h3 className="font-bold">营收趋势 <span className="text-xs font-normal text-muted">近 7 天</span></h3>
          <div className="mt-2 grid grid-cols-[120px_1fr] gap-2">
            <div>
              <p className="text-[22px] font-bold text-brand-500">¥{yuan(d.week.revenue)}</p>
              <p className="text-[11px] text-muted">
                较上周期 <Delta now={d.week.revenue} prev={d.lastWeek.revenue} pct />
              </p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                <div className="rounded-lg bg-gray-50 p-1.5">
                  <p className="text-[10px] text-muted">订单数</p>
                  <p className="text-[14px] font-bold">{d.week.orders}</p>
                  <p className="text-[10px]">
                    <Delta now={d.week.orders} prev={d.lastWeek.orders} pct />
                  </p>
                </div>
                <div className="rounded-lg bg-gray-50 p-1.5">
                  <p className="text-[10px] text-muted">客单价</p>
                  <p className="text-[14px] font-bold">¥{yuan(aov, 0)}</p>
                  <p className="text-[10px]">
                    <Delta now={aov} prev={lastAov} pct />
                  </p>
                </div>
              </div>
            </div>
            <AreaChart data={d.trend.map((t) => ({ label: t.day, value: t.revenue }))} format={(v) => `¥${Math.round(v / 100)}`} />
          </div>
        </div>

        <div className="rounded-card bg-white p-4 shadow-card">
          <h3 className="mb-1 font-bold">待办事项</h3>
          {[
            { t: "新订单", d: `有 ${d.newOrders} 个新订单待处理`, n: d.newOrders, href: "/merchant/orders?status=paid", c: "bg-brand-50 text-brand-500" },
            { t: "待核销验证", d: `有 ${d.toVerify} 笔自提凭证待核销`, n: d.toVerify, href: "/merchant/verify", c: "bg-orange-50 text-orange-500" },
            { t: "待发货", d: `有 ${d.toShip} 个快递订单待发货`, n: d.toShip, href: "/merchant/orders?status=toship", c: "bg-blue-50 text-blue-500" },
          ].map((x) => (
            <Link key={x.t} href={x.href} className="flex items-center gap-3 py-2.5">
              <span className={cn("flex h-9 w-9 items-center justify-center rounded-full", x.c)}>
                <ClipboardList size={18} />
              </span>
              <span className="flex-1">
                <span className="block text-[14px] font-semibold">{x.t}</span>
                <span className="block text-xs text-muted">{x.d}</span>
              </span>
              <span className={cn("rounded-full px-3 py-1 text-sm font-semibold", x.c)}>
                {x.n} <ChevronRight size={12} className="inline" />
              </span>
            </Link>
          ))}
        </div>

        <Link href="/merchant/perks" className="relative block overflow-hidden rounded-card bg-brand-gradient p-4 text-white">
          <p className="text-[20px] font-black italic">用票根拉新客 让生意更火爆</p>
          <p className="mt-1 text-xs">
            票根福利设置攻略 <span className="ml-1 rounded-full bg-amber-300 px-2 py-0.5 text-amber-900">立即查看 ›</span>
          </p>
          <Paintbrush className="absolute right-3 bottom-3 opacity-30" size={40} />
        </Link>
      </div>
      <MerchantTabBar active="home" />
    </div>
  );
}
