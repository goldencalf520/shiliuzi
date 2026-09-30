import Taro from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { AreaChart } from "@/components/biz";
import { Card, Delta, ErrorView, Icon, Loading, Mascot, cn } from "@/components/ui";
import { MERCHANT_TABS, WorkbenchBar, loadOrg } from "@/components/workbench";
import type { IconName } from "@/components/icon-data";
import { fmt, yuan } from "@shared/format";

interface Dash {
  today: { revenue: number; orders: number };
  yesterday: { revenue: number; orders: number };
  week: { revenue: number; orders: number };
  lastWeek: { revenue: number; orders: number };
  toVerify: number;
  toShip: number;
  afterSale: number;
  lowStock: number;
  newOrders: number;
  trend: { day: string; revenue: number }[];
}

export default function MerchantHome() {
  const { data, loading, error, reload } = usePageData(async () => {
    const org = await loadOrg("merchant");
    return { org, d: await api<Dash>("/merchant/dashboard") };
  });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { org, d } = data;
  const aov = d.week.orders ? Math.round(d.week.revenue / d.week.orders) : 0;
  return (
    <View className="min-h-screen">
      <View className="relative overflow-hidden bg-brand-gradient px-4 pt-3 pb-20 text-white">
        <View className="flex items-center gap-3">
          <View className="flex h-14 w-14 items-center justify-center rounded-full bg-white">
            <Mascot size={50} />
          </View>
          <View className="min-w-0 pr-16">
            <View className="text-[18px] font-bold">{org.name}</View>
            {org.kind === "brand" && <Text className="rounded bg-amber-300 px-1.5 text-[10px] text-amber-900">品牌合作伙伴</Text>}
            <View className="text-[12px]" onClick={() => org.partnerCode && Taro.setClipboardData({ data: org.partnerCode })}>
              合作编码：{org.partnerCode ?? "—"} 📋
            </View>
          </View>
        </View>
        <Mascot size={100} mood="cheer" className="absolute top-2 -right-3" />
      </View>
      <View className="relative z-10 -mt-14 px-3">
        <Card className="p-4">
          <View className="font-bold">
            今日数据 <Text className="ml-1 text-[12px] font-normal text-muted">截至 {fmt(new Date(), "MM-DD HH:mm")}</Text>
          </View>
          <View className="mt-3 flex text-center">
            {(
              [
                { icon: "wallet", c: "#f43f5e", v: `¥${yuan(d.today.revenue, 0)}`, l: "今日营收", sub: <Delta now={d.today.revenue} prev={d.yesterday.revenue} pct />, url: "/package-merchant/pages/orders/index" },
                { icon: "ticket", c: "#f97316", v: d.toVerify, l: "待核销", sub: "自提凭证", url: "/package-merchant/pages/verify/index" },
                { icon: "box", c: "#3b82f6", v: d.toShip, l: "待发货", sub: "快递订单", url: "/package-merchant/pages/orders/index?status=toship" },
                { icon: "shield-check", c: "#8b5cf6", v: d.afterSale, l: "售后中", sub: "退款申请", url: "/package-merchant/pages/orders/index?status=refunding" },
                { icon: "siren", c: "#fb7185", v: d.lowStock, l: "库存预警", sub: "去处理 ›", url: "/package-merchant/pages/products/index?low=1" },
              ] as { icon: IconName; c: string; v: string | number; l: string; sub: React.ReactNode; url: string }[]
            ).map((x) => (
              <View key={x.l} className="flex flex-1 flex-col items-center" onClick={() => go(x.url)}>
                <Icon name={x.icon} size={18} color={x.c} />
                <Text className="mt-1 text-[15px] font-bold">{x.v}</Text>
                <Text className="text-[11px] text-muted">{x.l}</Text>
                <Text className="text-[10px] text-muted">{x.sub}</Text>
              </View>
            ))}
          </View>
        </Card>
        <Card className="mt-3 flex flex-wrap py-3">
          {(
            [
              { l: "商品管理", url: "/package-merchant/pages/products/index", icon: "package", bg: "bg-brand-400" },
              { l: "订单管理", url: "/package-merchant/pages/orders/index", icon: "clipboard-list", bg: "bg-orange-400" },
              { l: "票根福利", url: "/package-merchant/pages/perks/index", icon: "ticket", bg: "bg-blue-500" },
              { l: "扫码核销", url: "/package-merchant/pages/verify/index", icon: "scan-line", bg: "bg-violet-500" },
              { l: "核销记录", url: "/package-merchant/pages/records/index", icon: "chart-column", bg: "bg-emerald-500" },
              { l: "发布商品", url: "/package-merchant/pages/product-edit/index", icon: "plus", bg: "bg-sky-400" },
            ] as { l: string; url: string; icon: IconName; bg: string }[]
          ).map((x) => (
            <View key={x.l} className="flex w-1/3 flex-col items-center gap-1.5 py-2 text-[13px]" onClick={() => go(x.url)}>
              <View className={cn("flex h-12 w-12 items-center justify-center rounded-2xl", x.bg)}>
                <Icon name={x.icon} size={22} color="#fff" />
              </View>
              {x.l}
            </View>
          ))}
        </Card>
        <Card className="mt-3 p-4">
          <View className="font-bold">
            营收趋势 <Text className="text-[12px] font-normal text-muted">近 7 天</Text>
          </View>
          <View className="mt-2 flex items-end gap-4">
            <Text className="text-[22px] font-bold text-brand-500">¥{yuan(d.week.revenue)}</Text>
            <Text className="pb-1 text-[12px] text-muted">
              订单 {d.week.orders} · 客单价 ¥{yuan(aov, 0)}
            </Text>
          </View>
          <AreaChart data={d.trend.map((t) => ({ label: t.day, value: t.revenue }))} format={(v) => `¥${Math.round(v / 100)}`} />
        </Card>
        <Card className="mt-3 p-4">
          <View className="mb-1 font-bold">待办事项</View>
          {[
            { t: "新订单", d: `有 ${d.newOrders} 个新订单待处理`, n: d.newOrders, url: "/package-merchant/pages/orders/index?status=paid" },
            { t: "待核销验证", d: `有 ${d.toVerify} 笔自提凭证待核销`, n: d.toVerify, url: "/package-merchant/pages/verify/index" },
            { t: "待发货", d: `有 ${d.toShip} 个快递订单待发货`, n: d.toShip, url: "/package-merchant/pages/orders/index?status=toship" },
          ].map((x) => (
            <View key={x.t} className="flex items-center gap-3 py-2.5" onClick={() => go(x.url)}>
              <View className="flex-1">
                <View className="text-[14px] font-semibold">{x.t}</View>
                <View className="text-[12px] text-muted">{x.d}</View>
              </View>
              <Text className="rounded-full bg-brand-50 px-3 py-1 text-[14px] font-semibold text-brand-500">{x.n} ›</Text>
            </View>
          ))}
        </Card>
      </View>
      <WorkbenchBar items={MERCHANT_TABS} active="home" />
    </View>
  );
}
