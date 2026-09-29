import Link from "next/link";
import { pageUser } from "@/server/auth";
import { listCoupons } from "@/server/services/users";
import { NavBar, Tabs } from "@/components/client";
import { Card, Empty, cn } from "@/components/ui";
import { fmt, yuan } from "@/shared/format";

export const metadata = { title: "优惠券与积分" };

export default async function CouponsPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab = "available" } = await searchParams;
  const user = await pageUser("/me/coupons");
  const all = await listCoupons(user.id);
  const list = all.filter((c) => (tab === "available" ? c.state === "available" : c.state !== "available"));
  return (
    <div className="pb-8">
      <NavBar title="优惠券与积分" />
      <div className="px-3 pt-2">
        <Card className="flex items-center justify-between bg-brand-gradient p-4 text-white">
          <div>
            <p className="text-xs opacity-90">石榴籽积分</p>
            <p className="text-[28px] font-bold tabular-nums">{user.points}</p>
            <p className="text-[11px] opacity-80">100 积分 = ¥1，商城下单最高抵扣 20%</p>
          </div>
          <Link href="/mall" className="rounded-full bg-white px-3 py-1.5 text-xs text-brand-500">
            去兑换
          </Link>
        </Card>
      </div>
      <div className="sticky top-12 z-20 mt-2 bg-page px-2">
        <Tabs
          value={tab === "points" ? "available" : tab}
          items={[
            { value: "available", label: "可使用", href: "/me/coupons?tab=available", badge: all.filter((c) => c.state === "available").length },
            { value: "used", label: "已使用/过期", href: "/me/coupons?tab=used" },
          ]}
        />
      </div>
      <div className="space-y-2.5 px-3 pt-2">
        {list.length === 0 && <Empty title="暂无优惠券" desc="参加赛事可获得票根福利券" />}
        {list.map((c) => (
          <div key={c.id} className={cn("flex overflow-hidden rounded-card bg-white shadow-card", c.state !== "available" && "opacity-60 grayscale")}>
            <div className="flex w-24 shrink-0 flex-col items-center justify-center bg-brand-gradient text-white">
              <p>
                <span className="text-sm">¥</span>
                <span className="text-[28px] font-bold">{yuan(c.amount, 0)}</span>
              </p>
              <p className="text-[11px] opacity-90">满{yuan(c.minSpend, 0)}可用</p>
            </div>
            <div className="flex-1 p-3">
              <p className="font-semibold">
                {c.title}
                {c.source === "stub" && <span className="ml-1 rounded bg-orange-100 px-1 text-[10px] text-orange-600">票根专享</span>}
              </p>
              <p className="mt-1 text-xs text-muted">适用：{c.scope === "event" ? "赛事报名" : c.scope === "mall" ? "石榴籽商城" : "全场通用"}</p>
              <p className="text-xs text-muted">有效期至 {fmt(c.expireAt, "YYYY.MM.DD")}</p>
            </div>
            {c.state === "available" && (
              <Link href={c.scope === "event" ? "/events" : "/mall"} className="mr-3 self-center rounded-full border border-brand-400 px-3 py-1 text-xs text-brand-500">
                去使用
              </Link>
            )}
            {c.state !== "available" && <span className="mr-3 self-center text-xs text-muted">{c.state === "used" ? "已使用" : "已过期"}</span>}
          </div>
        ))}
      </div>
    </div>
  );
}
