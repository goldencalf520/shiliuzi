import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { Badge, BottomBar, Button, ErrorView, Icon, Loading, Price, Tabs, cn } from "@/components/ui";
import { EventHeader } from "@/components/biz";
import type { EventDetail, TicketTypeRow } from "@/lib/types";
import { isPurchasable } from "@shared/event";
import { GENDER_LIMITS, type GenderLimit } from "@shared/constants";
import { fmt } from "@shared/format";
import { nextStepUrl } from "../../booking";

const EMOJI: Record<string, string> = { athlete: "🏀", audience: "🎫", family: "👨‍👧", vip: "👑" };
const available = (t: TicketTypeRow) => t.stock > 0 && (!t.saleEndAt || new Date(t.saleEndAt).getTime() > Date.now()) && (!t.saleStartAt || new Date(t.saleStartAt).getTime() <= Date.now());

export default function Tickets() {
  const { id, tt } = useParams();
  const [tab, setTab] = useState<"all" | "athlete" | "audience">("all");
  const [sel, setSel] = useState<number | null>(null);
  const { data: d, loading, error, reload } = usePageData(() => api<EventDetail>(`/events/${id}`), { reloadOnShow: false });
  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const chosenId = sel ?? d.types.find((t) => t.id === Number(tt) && available(t))?.id ?? d.types.find(available)?.id;
  const chosen = d.types.find((t) => t.id === chosenId);
  const purchasable = isPurchasable(d.phase);
  const list = d.types.filter((t) => (tab === "all" ? true : tab === "athlete" ? t.kind === "athlete" || t.kind === "family" : t.kind === "audience" || t.kind === "vip"));
  return (
    <View>
      <EventHeader ev={d.event} showReg />
      <View className="mx-3 mt-2 rounded-t-2xl bg-white px-2">
        <Tabs
          value={tab}
          onChange={setTab}
          items={[
            { value: "all", label: "全部" },
            { value: "athlete", label: "报名票" },
            { value: "audience", label: "观众票" },
          ]}
        />
      </View>
      <View className="px-3 pt-1">
        {list.map((t) => {
          const ok = available(t);
          const on = chosenId === t.id;
          return (
            <View key={t.id} className={cn("mb-2.5 flex items-start gap-3 rounded-card border-2 border-solid bg-white p-3.5 shadow-card", on ? "border-brand-400" : "border-transparent", !ok && "opacity-60")} onClick={() => ok && setSel(t.id)}>
              <View className={cn("mt-4 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 border-solid", on ? "border-brand-500 bg-brand-500" : "border-gray-300")}>
                {on && <Icon name="check" size={12} color="#fff" strokeWidth={3} />}
              </View>
              <View className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[22px]">{EMOJI[t.kind]}</View>
              <View className="min-w-0 flex-1">
                <View className="flex items-start justify-between gap-2">
                  <Text className="text-[15px] font-bold">{t.name}</Text>
                  <Price cents={t.price} suffix={t.mode === "team" ? "/队" : t.kind === "family" ? "/组" : "/人"} />
                </View>
                <View className="mt-1.5 flex flex-wrap gap-1">
                  <Badge tone="gray">{t.mode === "team" ? "团队票" : "个人票"}</Badge>
                  <Badge tone="gray">{t.minAge != null || t.maxAge != null ? `${t.minAge ?? 0}-${t.maxAge ?? "∞"}岁` : "不限年龄"}</Badge>
                  <Badge tone="gray">{t.gender === "any" ? "不限性别" : `限${GENDER_LIMITS[t.gender as GenderLimit]}`}</Badge>
                  {t.mode === "team" && <Badge tone="gray">{`${t.teamMin}-${t.teamMax}人队`}</Badge>}
                  {t.desc && <Badge>{t.desc}</Badge>}
                </View>
                <View className="mt-2 flex items-center justify-between text-[12px] text-muted">
                  <Text>
                    名额 {t.quota || "不限"} · <Text className={ok ? "text-brand-500" : ""}>剩余 {t.quota === 0 ? "充足" : t.stock}</Text>
                  </Text>
                  <View className="flex gap-1">
                    {t.needQualification && <Badge tone="orange">需资审</Badge>}
                    {ok ? <Badge tone="green">可报名</Badge> : <Badge tone="gray">{t.stock <= 0 ? "已售罄" : "未在售"}</Badge>}
                  </View>
                </View>
                {t.saleStartAt && (
                  <View className="mt-1.5 text-[11px] text-muted">
                    售卖时间 {fmt(t.saleStartAt, "MM.DD HH:mm")} - {fmt(t.saleEndAt, "MM.DD HH:mm")}
                  </View>
                )}
              </View>
            </View>
          );
        })}
        <View className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[13px] text-amber-700" onClick={() => go(`/package-event/pages/agreement/index?id=${id}&view=1`)}>
          <Icon name="shield-check" size={16} color="#b45309" />
          报名前需阅读并同意参赛协议
          <Text className="ml-auto text-[12px]">查看协议 ›</Text>
        </View>
      </View>
      <BottomBar>
        <Button size="lg" className="w-full" disabled={!purchasable || !chosen} onClick={() => chosen && go(nextStepUrl(id, chosen, d.event.realnameMode))}>
          {!purchasable ? "当前不在报名时间" : chosen ? `下一步 · ${nextStepUrl(id, chosen, d.event.realnameMode).includes("/confirm/") ? "确认订单" : nextStepUrl(id, chosen, d.event.realnameMode).includes("/agreement/") ? "阅读参赛协议" : "选择报名者"}` : "请选择票种"}
        </Button>
      </BottomBar>
    </View>
  );
}
