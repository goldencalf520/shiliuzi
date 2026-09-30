import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { replace } from "@/lib/nav";
import { requireLogin } from "@/lib/session";
import { run } from "@/lib/ui";
import { Badge, BottomBar, Button, Card, Checkbox, ErrorView, Icon, Img, Loading, Price, Sheet, Stepper, TextField, cn } from "@/components/ui";
import type { Coupon, EventDetail, Participant } from "@/lib/types";
import { describeRefund } from "@shared/event";
import { ageAt } from "@shared/idcard";
import { TICKET_KINDS, type TicketKind } from "@shared/constants";
import { fmt, fmtRange, maskName, yuan } from "@shared/format";

export default function Confirm() {
  const { id, tt, p, agreed: agreedParam } = useParams();
  const ids = (p ?? "").split(",").map(Number).filter((n) => n > 0);
  const { data, loading, error, reload } = usePageData(
    async () => {
      if (!requireLogin(`/package-event/pages/confirm/index?id=${id}&tt=${tt}&p=${p ?? ""}&agreed=${agreedParam ?? ""}`)) throw new Error("请先登录");
      const [d, people, coupons] = await Promise.all([api<EventDetail>(`/events/${id}`), ids.length ? api<Participant[]>("/participants") : Promise.resolve([]), api<Coupon[]>("/coupons?usable=1&scope=event")]);
      return { d, people: people.filter((x) => ids.includes(x.id)), coupons };
    },
    { reloadOnShow: false },
  );
  const [qty, setQty] = useState(1);
  const [identity, setIdentity] = useState<"athlete" | "parent" | "audience" | null>(null);
  const [teamName, setTeamName] = useState("");
  const [remark, setRemark] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [agreed, setAgreed] = useState(agreedParam === "1");
  const [couponId, setCouponId] = useState<number | null | undefined>(undefined);
  const [couponOpen, setCouponOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { d, people, coupons } = data;
  const t = d.types.find((x) => x.id === Number(tt));
  if (!t) return <ErrorView message="票种不存在" />;
  const at = d.event.startAt ? new Date(d.event.startAt) : new Date();
  const isTeam = t.mode === "team";
  const quantity = isTeam ? 1 : people.length || qty;
  const amount = t.price * quantity;
  const usable = coupons.filter((c) => c.minSpend <= amount).sort((a, b) => b.amount - a.amount);
  const cid = couponId === undefined ? (usable[0]?.id ?? null) : couponId;
  const coupon = usable.find((c) => c.id === cid);
  const discount = coupon ? Math.min(coupon.amount, amount) : 0;
  const minorsOnly = people.length > 0 && people.every((x) => x.relation !== "self" && (ageAt(x.birthDate, at) ?? 99) < 18);
  const idn = identity ?? (t.kind === "athlete" ? (minorsOnly ? "parent" : "athlete") : "audience");
  const fields = t.extraFields.filter((f) => f.name !== "队伍名称");
  const blockedMsg = t.agreementEnabled && !agreed ? "请同意协议" : isTeam && !teamName.trim() ? "请填写团队名" : "";

  const submit = async () => {
    setSubmitting(true);
    const o = await run(() =>
      api<{ id: number }>("/orders", {
        body: { eventId: d.event.id, ticketTypeId: t.id, participantIds: people.map((x) => x.id), quantity, identity: idn, teamName: isTeam ? teamName : undefined, remark, extra, couponId: cid ?? undefined, agreed },
      }),
    );
    setSubmitting(false);
    if (o) replace(`/package-order/pages/detail/index?id=${o.id}&pay=1`);
  };

  return (
    <View className="px-3 pt-2">
      <Card className="flex gap-3 p-3">
        <Img src={d.event.cover} className="h-[76px] w-[76px] shrink-0 rounded-xl" />
        <View className="min-w-0">
          <View className="line-clamp-2 text-[15px] font-bold">{d.event.title}</View>
          <View className="mt-1 text-[12px] text-muted">🕘 {fmtRange(d.event.startAt, d.event.endAt)}</View>
          <View className="truncate text-[12px] text-muted">
            📍 {d.event.city?.replace("市", "")} · {d.event.venue}
          </View>
        </View>
      </Card>

      {t.kind === "athlete" && (
        <Card className="mt-3 p-4">
          <View className="mb-3 font-bold">选择参与身份</View>
          <View className="flex gap-2">
            {(["athlete", "parent"] as const).map((k) => (
              <View key={k} className={cn("flex h-12 flex-1 items-center justify-center gap-2 rounded-xl border border-solid text-[14px]", idn === k ? "border-brand-400 bg-brand-50 font-semibold text-brand-600" : "border-gray-200")} onClick={() => setIdentity(k)}>
                {k === "athlete" ? "🏃 运动员" : "👨‍👧 家长代报名"}
              </View>
            ))}
          </View>
        </Card>
      )}

      <Card className="mt-3 p-4">
        <View className="flex items-center gap-2 font-bold">
          <View className="h-4 w-1 rounded-full bg-brand-500" />
          订单信息
        </View>
        <View className="mt-3 flex justify-between text-[14px]">
          <Text className="text-muted">票种</Text>
          <Text className="font-medium">
            {t.name} <Badge tone="blue">{TICKET_KINDS[t.kind as TicketKind]}</Badge>
          </Text>
        </View>
        <View className="mt-2.5 flex items-center justify-between text-[14px]">
          <Text className="text-muted">购买数量</Text>
          {isTeam || people.length ? <Text>{quantity}</Text> : <Stepper value={qty} min={1} max={Math.min(10, t.stock)} onChange={setQty} />}
        </View>
        <View className="mt-2.5 flex justify-between text-[14px]">
          <Text className="text-muted">单价</Text>
          <Text className="font-semibold text-brand-500">¥{yuan(t.price)}</Text>
        </View>
        {isTeam && (
          <View className="mt-3 flex items-center gap-3">
            <Text className="w-16 shrink-0 text-[14px] text-muted">团队名称</Text>
            <View className="flex-1">
              <TextField value={teamName} onChange={setTeamName} maxLength={20} counter placeholder="请输入团队名称" />
            </View>
          </View>
        )}
        {fields.map((f) => (
          <View key={f.name} className="mt-3 flex items-center gap-3">
            <Text className="w-16 shrink-0 text-[14px] text-muted">
              {f.required && <Text className="text-brand-500">*</Text>}
              {f.name}
            </Text>
            <View className="flex-1">
              <TextField value={extra[f.name] ?? ""} onChange={(v) => setExtra({ ...extra, [f.name]: v })} maxLength={40} placeholder={`请输入${f.name}`} />
            </View>
          </View>
        ))}
        <View className="mt-3 flex items-center gap-3">
          <Text className="w-16 shrink-0 text-[14px] text-muted">备注</Text>
          <View className="flex-1">
            <TextField value={remark} onChange={setRemark} maxLength={50} counter placeholder="选填，如：请安排同场次" />
          </View>
        </View>
        {people.length > 0 && (
          <View className="mt-4 border-0 border-t border-solid border-line pt-3">
            <View className="mb-2 text-[14px] font-semibold">已选报名者（{people.length}人）</View>
            {people.map((x, i) => (
              <View key={x.id} className="flex items-center gap-2 py-1.5 text-[13px]">
                <Icon name="user-round" size={15} color="#ff5c8f" />
                <Text className="w-14 font-medium">{maskName(x.name)}</Text>
                {isTeam && i === 0 && <Badge tone="blue">队长</Badge>}
                <Text className="ml-auto text-muted">身份证 {x.idNoMasked}</Text>
              </View>
            ))}
          </View>
        )}
      </Card>

      {t.needQualification && (
        <Card className="mt-3 flex gap-3 p-4">
          <Icon name="file-check-2" size={22} color="#fb923c" />
          <View>
            <View className="font-bold">资质审核提示</View>
            <View className="mt-1 text-[13px] text-gray-600">本票种需要资质审核（{t.qualificationReq}），审核未通过将全额退款。</View>
          </View>
        </Card>
      )}

      <Card className="mt-3 flex items-center gap-2 p-4" onClick={() => setCouponOpen(true)}>
        <Icon name="ticket-percent" size={18} color="#fc2a74" />
        <Text className="font-semibold">优惠券</Text>
        <Text className="ml-auto text-[13px] text-muted">{coupon ? <Text className="text-brand-500">已选 1 张，优惠 ¥{yuan(discount)}</Text> : usable.length ? `${usable.length} 张可用` : "暂无可用"}</Text>
        <Icon name="chevron-right" size={16} color="#d1d5db" />
      </Card>

      <Card className="mt-3 p-4">
        {t.agreementEnabled && (
          <Checkbox checked={agreed} onChange={setAgreed}>
            我已阅读并同意<Text className="text-brand-500">《参赛协议》《报名须知》</Text>
          </Checkbox>
        )}
        <View className="mt-3 overflow-hidden rounded-xl border border-solid border-line">
          <View className="bg-gray-50 px-3 py-2 text-[13px] font-semibold">退款规则</View>
          {describeRefund(t.refundRule).map((l) => (
            <View key={l} className="px-3 py-1 text-[12px] text-gray-600">
              · {l}
            </View>
          ))}
        </View>
      </Card>

      <BottomBar className="flex items-center gap-3">
        <View className="min-w-0 flex-1">
          <View className="text-[12px] whitespace-nowrap text-muted">应付金额{discount > 0 && <Text className="ml-1 text-brand-400">已优惠 ¥{yuan(discount)}</Text>}</View>
          <Price cents={amount - discount} size="lg" />
        </View>
        <Button size="lg" className="w-40" loading={submitting} disabled={!!blockedMsg} onClick={submit}>
          {blockedMsg || "提交订单"}
        </Button>
      </BottomBar>

      <Sheet open={couponOpen} onClose={() => setCouponOpen(false)} title="选择优惠券">
        <View className="pb-4">
          <View className={cn("mb-2 rounded-xl border border-solid p-3 text-[14px]", cid === null ? "border-brand-400 bg-brand-50" : "border-gray-200")} onClick={() => (setCouponId(null), setCouponOpen(false))}>
            不使用优惠券
          </View>
          {coupons.map((c) => {
            const ok = c.minSpend <= amount;
            return (
              <View key={c.id} className={cn("mb-2 flex items-center gap-3 rounded-xl border border-solid p-3", cid === c.id ? "border-brand-400 bg-brand-50" : "border-gray-200", !ok && "opacity-50")} onClick={() => ok && (setCouponId(c.id), setCouponOpen(false))}>
                <Text className="w-16 text-center text-[24px] font-bold text-brand-500">¥{yuan(c.amount, 0)}</Text>
                <View className="flex-1">
                  <View className="font-semibold">{c.title}</View>
                  <View className="text-[12px] text-muted">
                    满{yuan(c.minSpend, 0)}可用 · {fmt(c.expireAt, "YYYY.MM.DD")} 到期
                  </View>
                </View>
              </View>
            );
          })}
        </View>
      </Sheet>
    </View>
  );
}
