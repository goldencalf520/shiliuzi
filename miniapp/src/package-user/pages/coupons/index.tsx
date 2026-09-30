import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { useMe } from "@/lib/session";
import { Empty, Loading, Tabs, cn } from "@/components/ui";
import type { Coupon } from "@/lib/types";
import { fmt, yuan } from "@shared/format";

export default function Coupons() {
  const { me } = useMe();
  const [tab, setTab] = useState<"available" | "used">("available");
  const { data, loading } = usePageData(() => api<Coupon[]>("/coupons"));
  if (loading && !data) return <Loading />;
  const all = data ?? [];
  const list = all.filter((c) => (tab === "available" ? c.state === "available" : c.state !== "available"));
  return (
    <View className="min-h-screen px-3 pt-3">
      <View className="flex items-center justify-between rounded-card bg-brand-gradient p-4 text-white">
        <View>
          <View className="text-[12px]">石榴籽积分</View>
          <View className="text-[28px] font-bold">{me?.points ?? 0}</View>
          <View className="text-[11px]">100 积分 = ¥1，商城下单最高抵扣 20%</View>
        </View>
        <Text className="rounded-full bg-white px-3 py-1.5 text-[12px] text-brand-500" onClick={() => go("/pages/mall/index")}>
          去使用
        </Text>
      </View>
      <Tabs
        className="mt-2"
        value={tab}
        onChange={setTab}
        items={[
          { value: "available", label: "可使用", badge: all.filter((c) => c.state === "available").length },
          { value: "used", label: "已使用/过期" },
        ]}
      />
      {list.length === 0 && <Empty title="暂无优惠券" desc="参加赛事可获得票根福利券" />}
      {list.map((c) => (
        <View key={c.id} className={cn("mb-2.5 flex overflow-hidden rounded-card bg-white shadow-card", c.state !== "available" && "opacity-60")}>
          <View className="flex w-24 shrink-0 flex-col items-center justify-center bg-brand-gradient py-3 text-white">
            <Text className="text-[28px] font-bold">¥{yuan(c.amount, 0)}</Text>
            <Text className="text-[11px]">满{yuan(c.minSpend, 0)}可用</Text>
          </View>
          <View className="flex-1 p-3">
            <View className="font-semibold">
              {c.title} {c.source === "stub" && <Text className="rounded bg-orange-100 px-1 text-[10px] text-orange-600">票根专享</Text>}
            </View>
            <View className="mt-1 text-[12px] text-muted">适用：{c.scope === "event" ? "赛事报名" : c.scope === "mall" ? "石榴籽商城" : "全场通用"}</View>
            <View className="text-[12px] text-muted">有效期至 {fmt(c.expireAt, "YYYY.MM.DD")}</View>
          </View>
          {c.state === "available" ? (
            <Text className="mr-3 self-center rounded-full border border-solid border-brand-400 px-3 py-1 text-[12px] text-brand-500" onClick={() => go(c.scope === "event" ? "/pages/events/index" : "/pages/mall/index")}>
              去使用
            </Text>
          ) : (
            <Text className="mr-3 self-center text-[12px] text-muted">{c.state === "used" ? "已使用" : "已过期"}</Text>
          )}
        </View>
      ))}
    </View>
  );
}
