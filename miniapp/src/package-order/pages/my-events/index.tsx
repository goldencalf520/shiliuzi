import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { Button, Img, Loading, Mascot, Tabs, btnClass, cn } from "@/components/ui";
import type { EventRow, Order, TicketTypeRow } from "@/lib/types";
import { AWARDS, type Award } from "@shared/constants";
import { fmtRange } from "@shared/format";

type Row = { order: Order; event: EventRow | null; ticketType: TicketTypeRow | null };
interface Cert {
  cert: { id: number; eventId: number; award: string; groupName: string };
  event: { id: number; title: string };
}

export default function MyEvents() {
  const params = useParams();
  const [tab, setTab] = useState(params.tab ?? "reg");
  const { data, loading } = usePageData(async () => {
    const [orders, certs] = await Promise.all([api<Row[]>("/orders?kind=event"), api<Cert[]>("/certificates")]);
    return { orders, certs };
  });
  if (loading && !data) return <Loading />;
  const now = Date.now();
  const valid = (data?.orders ?? []).filter((r) => ["pending", "paid", "completed", "refunding"].includes(r.order.status) && r.event);
  const ended = (r: Row) => new Date(r.event?.endAt ?? 0).getTime() < now;
  const reg = valid.filter((r) => !ended(r) && (r.ticketType?.kind === "athlete" || r.ticketType?.kind === "family"));
  const watch = valid.filter((r) => !ended(r) && (r.ticketType?.kind === "audience" || r.ticketType?.kind === "vip"));
  const past = valid.filter(ended);
  const certs = data?.certs ?? [];
  const list = tab === "watch" ? watch : tab === "ended" ? past : reg;
  const empty = (tab === "cert" ? certs.length : list.length) === 0;
  return (
    <View className="min-h-screen pb-8">
      <View className="px-3 pt-2">
        <View className="relative overflow-hidden rounded-card bg-brand-gradient p-5 text-white">
          <View className="text-[22px] font-black italic">爱我石榴籽</View>
          <View className="text-[22px] font-black italic">运动向未来</View>
          <View className="mt-1 text-[12px]">快乐运动 · 健康成长</View>
          <Mascot size={100} mood="cheer" className="absolute right-0 -bottom-2" />
        </View>
      </View>
      <View className="sticky top-0 z-20 mt-2 bg-page px-2">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "reg", label: "报名中", badge: reg.length },
            { value: "watch", label: "观赛票", badge: watch.length },
            { value: "ended", label: "已结束", badge: past.length },
            { value: "cert", label: "成绩证书", badge: certs.length },
          ]}
        />
      </View>
      {empty ? (
        <View className="flex flex-col items-center px-8 pt-8 text-center">
          <Mascot size={140} />
          <View className="mt-5 text-[20px] font-black">✦ 还没有赛事记录 ✦</View>
          <View className="mt-2 text-[13px] leading-relaxed text-muted">你还没有参加过任何赛事哦，快去发现更多精彩赛事吧！❤️</View>
          <Button size="lg" className="mt-6 w-full" onClick={() => go("/pages/events/index")}>
            去看看热门赛事 ›
          </Button>
        </View>
      ) : tab === "cert" ? (
        <View className="flex flex-wrap justify-between px-3 pt-3">
          {certs.map(({ cert, event }) => (
            <View key={cert.id} className="mb-3 w-[48.5%] overflow-hidden rounded-card bg-white shadow-card" onClick={() => go(`/package-order/pages/certificate/index?id=${cert.id}`)}>
              <View className="flex h-[110px] flex-col items-center justify-center bg-gradient-to-br from-brand-50 to-amber-50">
                <Text className="text-[36px]">🏅</Text>
                <Text className="mt-1 text-[18px] font-black text-brand-500">{AWARDS[cert.award as Award]}</Text>
              </View>
              <View className="p-2.5">
                <View className="line-clamp-2 text-[13px] font-semibold">{event.title}</View>
                <View className="mt-1 text-[11px] text-muted">{cert.groupName}</View>
              </View>
            </View>
          ))}
        </View>
      ) : (
        <View className="px-3 pt-3">
          {list.map(({ order: o, event: ev, ticketType: tt }) => {
            const isWatch = tt?.kind === "audience" || tt?.kind === "vip";
            const cert = certs.find((c) => c.cert.eventId === ev?.id);
            return (
              <View key={o.id} className="mb-3 flex gap-3 rounded-card bg-white p-3 shadow-card">
                <View className="relative h-[110px] w-[96px] shrink-0 overflow-hidden rounded-xl">
                  <Img src={ev!.cover} className="h-full w-full" />
                  <Text className={cn("absolute top-0 left-0 rounded-br-lg px-1.5 py-0.5 text-[10px] text-white", tab === "ended" ? "bg-gray-500" : isWatch ? "bg-sky-500" : "bg-brand-500")}>{tab === "ended" ? "已结束" : isWatch ? "观赛票" : "报名中"}</Text>
                </View>
                <View className="flex min-w-0 flex-1 flex-col">
                  <View className="line-clamp-2 text-[15px] font-semibold" onClick={() => go(`/package-event/pages/detail/index?id=${ev!.id}`)}>
                    {ev!.title}
                  </View>
                  <View className="mt-1 text-[12px] text-muted">🕘 {fmtRange(ev!.startAt, ev!.endAt)}</View>
                  <View className="truncate text-[12px] text-muted">
                    📍 {ev!.city?.replace("市", "")} {ev!.venue}
                  </View>
                  <View className="mt-1 text-[12px]">
                    订单状态：
                    <Text className={o.status === "pending" || o.auditStatus === "pending" ? "text-orange-500" : tab === "ended" ? "text-muted" : "text-blue-500"}>
                      {o.status === "pending" ? "待支付" : o.auditStatus === "pending" ? "报名审核中" : tab === "ended" ? "已结束" : isWatch ? "购票成功" : "报名成功"}
                    </Text>
                  </View>
                  <View className="mt-auto flex gap-2 pt-2">
                    <View className={cn(btnClass("ghost", "xs"), "flex-1 rounded-lg")} onClick={() => go(`/package-order/pages/detail/index?id=${o.id}`)}>
                      查看订单
                    </View>
                    {tab === "ended" ? (
                      cert ? (
                        <View className={cn(btnClass("outline", "xs"), "flex-1 rounded-lg")} onClick={() => go(`/package-order/pages/certificate/index?id=${cert.cert.id}`)}>
                          查看证书
                        </View>
                      ) : (
                        <View className={cn(btnClass("ghost", "xs"), "flex-1 rounded-lg text-muted")}>成绩待发布</View>
                      )
                    ) : (
                      <View className={cn(btnClass(isWatch ? "blue" : "primary", "xs"), "flex-1 rounded-lg shadow-none")} onClick={() => go(`/package-order/pages/detail/index?id=${o.id}`)}>
                        {o.status === "pending" ? "去支付" : isWatch ? "查看电子票" : "查看报名"}
                      </View>
                    )}
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}
