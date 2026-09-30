/** Editor bottom sheets: ticket type (新增/编辑票种), tags (选择赛事标签), event product (带货商品) */
import { Picker, Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { run, toast } from "@/lib/ui";
import { Button, Field, Icon, Mascot, Segmented, Sheet, Stepper, Switch, TextArea, TextField, cn } from "@/components/ui";
import type { TicketTypeRow } from "@/lib/types";
import type { ExtraField, RefundRule } from "@shared/types";
import { EVENT_TAG_PRESETS } from "@shared/constants";

export interface TTForm {
  id?: number;
  sold?: number;
  name: string;
  kind: string;
  mode: string;
  desc: string;
  price: string;
  quota: number;
  teamMin: number;
  teamMax: number;
  needQualification: boolean;
  qualificationReq: string;
  agreementEnabled: boolean;
  minAge: number;
  maxAge: number;
  gender: string;
  extraFields: ExtraField[];
  refundRule: RefundRule;
  settleTrigger: string;
  settleDays: number;
  sort: number;
}

export const ttFromRow = (t?: TicketTypeRow): TTForm =>
  t
    ? {
        id: t.id,
        sold: t.sold,
        name: t.name,
        kind: t.kind,
        mode: t.mode,
        desc: t.desc ?? "",
        price: String(t.price / 100),
        quota: t.quota,
        teamMin: t.teamMin,
        teamMax: t.teamMax,
        needQualification: t.needQualification,
        qualificationReq: t.qualificationReq ?? "",
        agreementEnabled: t.agreementEnabled,
        minAge: t.minAge ?? 0,
        maxAge: t.maxAge ?? 0,
        gender: t.gender,
        extraFields: t.extraFields,
        refundRule: t.refundRule,
        settleTrigger: t.settleTrigger,
        settleDays: t.settleDays,
        sort: t.sort,
      }
    : { name: "", kind: "athlete", mode: "individual", desc: "", price: "", quota: 100, teamMin: 3, teamMax: 4, needQualification: false, qualificationReq: "", agreementEnabled: true, minAge: 0, maxAge: 0, gender: "any", extraFields: [], refundRule: { type: "before_deadline", ratio: 80, hours: 24 }, settleTrigger: "deadline", settleDays: 7, sort: 10 };

const GENDERS = [
  ["any", "不限"],
  ["male", "男"],
  ["female", "女"],
] as const;

export function TicketTypeSheet({ eventId, initial, onClose, onSaved }: { eventId: number; initial: TTForm; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState<TTForm>(initial);
  const [field, setField] = useState("");
  const [busy, setBusy] = useState(false);
  const R = f.refundRule;
  const save = async () => {
    setBusy(true);
    const body = {
      name: f.name,
      kind: f.kind,
      mode: f.mode,
      desc: f.desc || undefined,
      price: Math.round(Number(f.price || 0) * 100),
      quota: f.quota,
      teamMin: f.teamMin,
      teamMax: f.teamMax,
      needQualification: f.needQualification,
      qualificationReq: f.qualificationReq || undefined,
      agreementEnabled: f.agreementEnabled,
      minAge: f.minAge || null,
      maxAge: f.maxAge || null,
      gender: f.gender,
      extraFields: f.extraFields,
      refundRule: R,
      settleTrigger: f.settleTrigger,
      settleDays: f.settleDays,
      sort: f.sort,
    };
    const r = await run(() => (f.id ? api(`/organizer/events/${eventId}/ticket-types/${f.id}`, { method: "PUT", body }) : api(`/organizer/events/${eventId}/ticket-types`, { body })), { success: "票种已保存" });
    setBusy(false);
    if (r) onSaved();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={f.id ? "编辑票种" : "新增票种"}
      footer={
        <Button size="lg" className="w-full" loading={busy} disabled={!f.name || f.price === ""} onClick={save}>
          保存票种库存
        </Button>
      }
    >
      <Field label="票种名称" required>
        <TextField value={f.name} onChange={(v) => setF({ ...f, name: v })} maxLength={30} counter placeholder="如：U10 半场 3×3 组" />
      </Field>
      <Field label="票种类别" required>
        <Segmented
          size="sm"
          value={f.kind}
          onChange={(v) => setF({ ...f, kind: v, mode: v === "athlete" ? f.mode : "individual" })}
          options={[
            { value: "athlete", label: "运动员" },
            { value: "audience", label: "观众" },
            { value: "family", label: "亲子" },
            { value: "vip", label: "VIP" },
          ]}
        />
      </Field>
      <Field label="票种模式">
        <Segmented
          value={f.mode}
          onChange={(v) => setF({ ...f, mode: v })}
          options={[
            { value: "individual", label: "个人" },
            { value: "team", label: "团队" },
          ]}
        />
      </Field>
      <Field label="权益说明">
        <TextField value={f.desc} onChange={(v) => setF({ ...f, desc: v })} maxLength={20} placeholder="如：含参赛权益包（选填）" />
      </Field>
      <Field label="报名费（元）" required>
        <TextField value={f.price} type="digit" onChange={(v) => setF({ ...f, price: v.replace(/[^\d.]/g, "") })} placeholder="请输入报名费" />
      </Field>
      <Field label="名额上限" required hint={f.sold ? `已售 ${f.sold}；0 表示不限` : "0 表示不限名额"}>
        <Stepper value={f.quota} onChange={(v) => setF({ ...f, quota: v })} min={0} max={100000} step={10} />
      </Field>
      {f.mode === "team" && (
        <Field label="团队人数">
          <View className="flex items-center gap-2">
            <Stepper value={f.teamMin} onChange={(v) => setF({ ...f, teamMin: v, teamMax: Math.max(v, f.teamMax) })} min={2} max={20} />
            <Text>至</Text>
            <Stepper value={f.teamMax} onChange={(v) => setF({ ...f, teamMax: v })} min={f.teamMin} max={20} />
          </View>
        </Field>
      )}
      <View className="flex items-center justify-between py-2.5">
        <Text className="text-[14px]">资质审核</Text>
        <Switch checked={f.needQualification} onChange={(v) => setF({ ...f, needQualification: v })} />
      </View>
      {f.needQualification && (
        <Field label="资审要求" required>
          <TextArea value={f.qualificationReq} onChange={(v) => setF({ ...f, qualificationReq: v })} maxLength={200} className="h-20" placeholder="如：需上传学生证、监护人同意书" />
        </Field>
      )}
      <View className="flex items-center justify-between py-2.5">
        <Text className="text-[14px]">参赛协议</Text>
        <Switch checked={f.agreementEnabled} onChange={(v) => setF({ ...f, agreementEnabled: v })} />
      </View>
      <View className="mt-2 mb-1 font-semibold">报名限制</View>
      <View className="flex gap-2 text-[12px]">
        <View className="flex-1">
          <View className="mb-1 text-muted">最小年龄</View>
          <Stepper value={f.minAge} onChange={(v) => setF({ ...f, minAge: v })} min={0} max={100} />
        </View>
        <View className="flex-1">
          <View className="mb-1 text-muted">最大年龄(0=不限)</View>
          <Stepper value={f.maxAge} onChange={(v) => setF({ ...f, maxAge: v })} min={0} max={100} />
        </View>
      </View>
      <View className="mt-2 flex items-center gap-2 text-[13px]">
        <Text className="text-muted">性别限制</Text>
        {GENDERS.map(([k, l]) => (
          <Text key={k} className={cn("rounded-lg border border-solid px-3 py-1", f.gender === k ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")} onClick={() => setF({ ...f, gender: k })}>
            {l}
          </Text>
        ))}
      </View>
      <View className="mt-4 mb-2 font-semibold">附加报名字段</View>
      {f.extraFields.map((x, i) => (
        <View key={i} className="mb-1.5 flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[13px]">
          {x.name}
          <Text className={cn("rounded px-1.5 text-[11px]", x.required ? "bg-brand-50 text-brand-500" : "bg-gray-200 text-gray-500")} onClick={() => setF({ ...f, extraFields: f.extraFields.map((y, j) => (j === i ? { ...y, required: !y.required } : y)) })}>
            {x.required ? "必填" : "选填"}
          </Text>
          <View className="ml-auto" onClick={() => setF({ ...f, extraFields: f.extraFields.filter((_, j) => j !== i) })}>
            <Icon name="trash-2" size={14} color="#9ca3af" />
          </View>
        </View>
      ))}
      <View className="flex gap-2">
        <View className="flex-1">
          <TextField value={field} onChange={setField} maxLength={10} placeholder="如：学校名称" />
        </View>
        <Button variant="outline" disabled={!field.trim()} onClick={() => (setF({ ...f, extraFields: [...f.extraFields, { name: field.trim(), required: true }] }), setField(""))}>
          + 添加
        </Button>
      </View>
      <View className="mt-4 mb-2 font-semibold">退款规则</View>
      <Segmented
        size="sm"
        value={R.type}
        onChange={(v) => setF({ ...f, refundRule: { ...R, type: v } })}
        options={[
          { value: "before_deadline", label: "报名截止前" },
          { value: "before_start", label: "开赛前" },
          { value: "none", label: "不退款" },
        ]}
      />
      {R.type !== "none" && (
        <View className="mt-2 flex gap-2 text-[12px]">
          <View className="flex-1">
            <View className="mb-1 text-muted">退款比例 %</View>
            <Stepper value={R.ratio} onChange={(v) => setF({ ...f, refundRule: { ...R, ratio: v } })} min={0} max={100} step={5} />
          </View>
          {R.type === "before_start" && (
            <View className="flex-1">
              <View className="mb-1 text-muted">开赛前小时数</View>
              <Stepper value={R.hours ?? 24} onChange={(v) => setF({ ...f, refundRule: { ...R, hours: v } })} min={1} max={720} />
            </View>
          )}
        </View>
      )}
      <View className="mt-4 mb-2 font-semibold">分账设置</View>
      <View className="flex items-center gap-2 text-[13px]">
        <Picker mode="selector" range={["报名截止后", "核销触发"]} onChange={(e) => setF({ ...f, settleTrigger: Number(e.detail.value) === 1 ? "verify" : "deadline" })}>
          <View className="rounded-lg border border-solid border-gray-200 px-3 py-2">{f.settleTrigger === "verify" ? "核销触发" : "报名截止后"} ▾</View>
        </Picker>
        <Picker mode="selector" range={["3 天", "7 天", "15 天", "30 天"]} onChange={(e) => setF({ ...f, settleDays: [3, 7, 15, 30][Number(e.detail.value)] })}>
          <View className="rounded-lg border border-solid border-gray-200 px-3 py-2">结算 {f.settleDays} 天 ▾</View>
        </Picker>
        <Text className="text-muted">排序</Text>
        <Stepper value={f.sort} onChange={(v) => setF({ ...f, sort: v })} min={0} max={999} />
      </View>
      <View className="h-4" />
    </Sheet>
  );
}

export function TagsSheet({ eventId, value, options, onClose, onSaved }: { eventId: number; value: string[]; options: string[]; onClose: () => void; onSaved: () => void }) {
  const [sel, setSel] = useState(value);
  const all = [...new Set([...(options.length ? options : EVENT_TAG_PRESETS), ...value])];
  return (
    <Sheet
      open
      onClose={onClose}
      footer={
        <Button size="lg" className="w-full" onClick={async () => (await run(() => api(`/organizer/events/${eventId}/tags`, { method: "PUT", body: { tags: sel } }), { success: "标签已保存" })) && onSaved()}>
          保存标签
        </Button>
      }
    >
      <View className="flex items-center gap-3 pt-2 pb-4">
        <Mascot size={60} />
        <View>
          <View className="text-[20px] font-black">选择赛事标签</View>
          <View className="text-[12px] text-muted">可多选（最多 8 个），用于展示赛事卖点</View>
        </View>
      </View>
      <View className="flex flex-wrap justify-between">
        {all.map((t) => {
          const on = sel.includes(t);
          return (
            <View
              key={t}
              className={cn("mb-2.5 flex h-12 w-[31%] items-center justify-center rounded-xl text-[14px] font-semibold", on ? "bg-brand-gradient text-white" : "border border-solid border-gray-200 bg-gray-50 text-gray-600")}
              onClick={() => setSel(on ? sel.filter((x) => x !== t) : sel.length >= 8 ? (toast("最多选择 8 个标签"), sel) : [...sel, t])}
            >
              {t} {on && "✓"}
            </View>
          );
        })}
      </View>
    </Sheet>
  );
}

export interface EPForm {
  id?: number;
  spuId: string;
  skuId: string;
  commissionRate: number;
  sort: number;
  ruleSnapshot: string;
  enabled: boolean;
}

export function EventProductSheet({ eventId, initial, onClose, onSaved }: { eventId: number; initial: EPForm; onClose: () => void; onSaved: () => void }) {
  const [f, setF] = useState(initial);
  const save = async () => {
    const body = { spuId: f.spuId, skuId: f.skuId || "0", commissionRate: f.commissionRate, sort: f.sort, ruleSnapshot: f.ruleSnapshot, enabled: f.enabled };
    const r = await run(() => (f.id ? api(`/organizer/events/${eventId}/products/${f.id}`, { method: "PUT", body }) : api(`/organizer/events/${eventId}/products`, { body })), { success: "已保存" });
    if (r) onSaved();
  };
  return (
    <Sheet
      open
      onClose={onClose}
      title={f.id ? "编辑带货商品" : "新增带货商品"}
      footer={
        <Button size="lg" className="w-full" disabled={!f.spuId || !f.ruleSnapshot} onClick={save}>
          保存商品
        </Button>
      }
    >
      <Field label="SPU ID" required inline={false} hint="填写商城商品 ID 即可自动关联">
        <TextField value={f.spuId} onChange={(v) => setF({ ...f, spuId: v })} />
      </Field>
      <Field label="SKU ID" required inline={false} hint="0 表示按 SPU">
        <TextField value={f.skuId} onChange={(v) => setF({ ...f, skuId: v })} />
      </Field>
      <View className="flex gap-4">
        <Field label="佣金比例（%）" inline={false}>
          <Stepper value={f.commissionRate} onChange={(v) => setF({ ...f, commissionRate: v })} min={0} max={50} />
        </Field>
        <Field label="排序值" inline={false}>
          <Stepper value={f.sort} onChange={(v) => setF({ ...f, sort: v })} min={0} max={999} />
        </Field>
      </View>
      <Field label="佣金规则快照" required inline={false}>
        <TextArea value={f.ruleSnapshot} onChange={(v) => setF({ ...f, ruleSnapshot: v })} maxLength={500} />
      </Field>
      <View className="flex items-center justify-between py-3">
        <View>
          <View className="text-[14px]">启停状态</View>
          <View className="text-[12px] text-muted">关闭后商品不会在前端展示</View>
        </View>
        <Switch checked={f.enabled} onChange={(v) => setF({ ...f, enabled: v })} />
      </View>
    </Sheet>
  );
}
