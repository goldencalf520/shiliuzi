import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { refreshMe, requireLogin } from "@/lib/session";
import { toast } from "@/lib/ui";
import { Badge, BottomBar, Button, ErrorView, Icon, Loading, cn } from "@/components/ui";
import { EventHeader } from "@/components/biz";
import type { EventDetail, Participant } from "@/lib/types";
import { checkEligibility } from "@shared/event";
import { PARTICIPANT_VERIFY, RELATIONS, TICKET_MODES, type ParticipantVerify, type Relation, type TicketMode } from "@shared/constants";
import { maskName, maskPhone } from "@shared/format";

export default function ParticipantsPick() {
  const { id, tt, agreed } = useParams();
  const self = `/package-event/pages/participants/index?id=${id}&tt=${tt}&agreed=${agreed ?? ""}`;
  const { data, loading, error, reload } = usePageData(async () => {
    if (!requireLogin(self)) throw new Error("请先登录");
    const [d, people, me] = await Promise.all([api<EventDetail>(`/events/${id}`), api<Participant[]>("/participants"), refreshMe()]);
    return { d, people, verified: !!me?.realName };
  });
  const [sel, setSel] = useState<number[] | null>(null);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { d, people, verified } = data;
  const t = d.types.find((x) => x.id === Number(tt));
  if (!t) return <ErrorView message="票种不存在" />;
  const at = d.event.startAt ? new Date(d.event.startAt) : new Date();
  const min = t.mode === "team" ? t.teamMin : 1;
  const max = t.mode === "team" ? t.teamMax : Math.min(10, t.stock);
  const needRealname = d.event.realnameMode === "idcard" || d.event.realnameMode === "face";
  const inel = (p: Participant) => checkEligibility(t, p, at);
  const ok = (p: Participant) => p.verifyStatus === "verified" && !inel(p);
  const chosen = sel ?? people.filter((p) => p.isDefault && ok(p)).map((p) => p.id).slice(0, max);
  const blocked = needRealname && !verified;
  return (
    <View>
      <EventHeader ev={d.event}>
        <View className="mt-3 flex rounded-xl bg-brand-50 py-2 text-center text-[11px]">
          {[
            ["票种", t.name],
            ["模式", `${TICKET_MODES[t.mode as TicketMode]}票`],
            ["人数要求", t.mode === "team" ? `${t.teamMin}-${t.teamMax}人` : `1-${max}人`],
            ["年龄要求", t.minAge != null || t.maxAge != null ? `${t.minAge ?? 0}-${t.maxAge ?? "不限"}岁` : "不限"],
          ].map(([k, v]) => (
            <View key={k} className="min-w-0 flex-1">
              <View className="text-muted">{k}</View>
              <View className="truncate px-1 font-semibold">{v}</View>
            </View>
          ))}
        </View>
      </EventHeader>
      <View className="px-3 pt-2">
        {blocked ? (
          <View className="flex items-center gap-2 rounded-xl border border-solid border-amber-200 bg-amber-50 px-3 py-3 text-[13px] text-amber-700" onClick={() => go(`/package-user/pages/verify/index?next=${encodeURIComponent(self)}`)}>
            <Icon name="circle-alert" size={16} color="#b45309" />
            该赛事需实名认证，请先完成账号实名认证 ›
          </View>
        ) : (
          <View className="flex items-center gap-2 rounded-xl border border-solid border-emerald-200 bg-emerald-50 px-3 py-3 text-[13px] text-emerald-700">
            <Icon name="shield-check" size={16} color="#047857" />
            {verified ? "当前账号已完成实名认证，可直接选择报名者。" : "当前赛事无需实名，可直接选择报名者。"}
          </View>
        )}
        <View className="my-3 flex items-end justify-between px-1">
          <View>
            <Text className="text-[16px] font-bold">请选择报名者</Text>
            <Text className="ml-2 text-[12px] text-muted">{max > 1 ? `可多选，最多 ${max} 人` : "单选"}</Text>
          </View>
          <Text className="text-[14px]">
            已选 <Text className="font-bold text-brand-500">{chosen.length}</Text>/{max} 人
          </Text>
        </View>
        {people.map((p) => {
          const on = chosen.includes(p.id);
          const bad = inel(p);
          return (
            <View
              key={p.id}
              className={cn("mb-2.5 flex items-center gap-3 rounded-card border border-solid bg-white p-3.5 shadow-card", on ? "border-brand-300" : "border-transparent")}
              onClick={() => {
                if (!ok(p)) return toast(bad ?? `${p.name} ${PARTICIPANT_VERIFY[p.verifyStatus as ParticipantVerify]}，暂不可选`);
                setSel(on ? chosen.filter((x) => x !== p.id) : chosen.length >= max ? (toast(`最多选择 ${max} 人`), chosen) : [...chosen, p.id]);
              }}
            >
              <View className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2 border-solid", on ? "border-brand-500 bg-brand-500" : ok(p) ? "border-gray-300" : "border-gray-200 bg-gray-100")}>
                {on && <Icon name="check" size={14} color="#fff" strokeWidth={3} />}
              </View>
              <View className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-[18px]">{p.gender === "female" ? "👧" : "👦"}</View>
              <View className="min-w-0 flex-1">
                <View className="flex items-center gap-1.5">
                  <Text className="text-[16px] font-bold">{maskName(p.name)}</Text>
                  <Badge tone={p.relation === "self" ? "brand" : p.relation === "family" ? "purple" : "blue"}>{RELATIONS[p.relation as Relation]}</Badge>
                  {p.isDefault && <Badge tone="orange">默认</Badge>}
                </View>
                <View className="mt-1 text-[12px] text-muted">身份证 {p.idNoMasked}</View>
                <View className="text-[12px] text-muted">手机号 {maskPhone(p.phone)}</View>
                {bad && <View className="mt-1 text-[12px] text-orange-500">{bad}</View>}
              </View>
              <Text className={cn("shrink-0 text-[13px]", p.verifyStatus === "verified" ? "text-emerald-600" : p.verifyStatus === "verifying" ? "text-orange-500" : "text-red-500")}>
                {PARTICIPANT_VERIFY[p.verifyStatus as ParticipantVerify]}
              </Text>
            </View>
          );
        })}
        <View className="flex items-center gap-3 rounded-card bg-white p-4 shadow-card" onClick={() => go("/package-user/pages/participants/index")}>
          <Icon name="user-cog" size={20} />
          <Text className="font-semibold">管理报名人</Text>
          <Text className="text-[12px] text-muted">新增、编辑或删除报名人档案</Text>
          <Icon name="chevron-right" size={16} color="#d1d5db" className="ml-auto" />
        </View>
      </View>
      <BottomBar>
        <Button
          size="lg"
          className="w-full"
          disabled={blocked || chosen.length < min}
          onClick={() => go(`/package-event/pages/confirm/index?id=${id}&tt=${tt}&p=${chosen.join(",")}&agreed=${agreed ?? ""}`)}
        >
          {chosen.length < min ? `请至少选择 ${min} 人` : "下一步 · 确认订单"}
        </Button>
      </BottomBar>
    </View>
  );
}
