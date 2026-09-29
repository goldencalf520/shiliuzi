"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowDownToLine, Bell, Copy, GripVertical, Info, LocateFixed, Plus, Send, Trash2, Undo2, X } from "lucide-react";
import { api } from "@/lib/api";
import {
  ApiButton,
  Button,
  Field,
  ImagePicker,
  Segmented,
  SelectInput,
  Sheet,
  Stepper,
  Switch,
  TextArea,
  TextInput,
  confirmDialog,
  inputCls,
  promptDialog,
  toast,
  useAction,
} from "./client";
import { Mascot } from "./mascot";
import { cn } from "./ui";
import { PROVINCES, SPORTS, EVENT_TAG_PRESETS } from "@/shared/constants";
import { parseCstInput, toCstInput } from "@/shared/format";
import type { EventGroup, ExtraField, RefundRule, ScheduleItem, Sponsor } from "@/shared/types";

/* ───────── list actions ───────── */

export function OrgEventActions({ eventId, status }: { eventId: number; status: string }) {
  const router = useRouter();
  const [notifyOpen, setNotifyOpen] = useState(false);
  const [copy, copying] = useAction(() => api<{ id: number }>(`/organizer/events/${eventId}/copy`, { body: {} }), { success: "已复制为草稿" });
  return (
    <>
      <button
        disabled={copying}
        onClick={async () => {
          const r = await copy();
          if (r) router.push(`/organizer/events/${r.id}`);
        }}
        className="flex items-center justify-center gap-1 py-1.5"
      >
        <Copy size={14} /> 复制
      </button>
      {status === "published" ? (
        <ApiButton path={`/organizer/events/${eventId}/offline`} variant="ghost" size="xs" className="border-0 text-blue-500" confirmText="下架后用户将无法报名/购票，确定下架吗？" success="已下架">
          <ArrowDownToLine size={14} /> 下架
        </ApiButton>
      ) : status === "pending" ? (
        <ApiButton path={`/organizer/events/${eventId}/withdraw`} variant="ghost" size="xs" className="border-0 text-orange-500" success="已撤回审核">
          <Undo2 size={14} /> 撤回
        </ApiButton>
      ) : (
        <ApiButton path={`/organizer/events/${eventId}/submit`} variant="ghost" size="xs" className="border-0 text-brand-500" success="已提交审核">
          <Send size={14} /> 发布
        </ApiButton>
      )}
      <button onClick={() => setNotifyOpen(true)} className="flex items-center justify-center gap-1 py-1.5">
        <Bell size={14} /> 通知
      </button>
      <NotifySheet eventId={eventId} open={notifyOpen} onClose={() => setNotifyOpen(false)} />
    </>
  );
}

export function NotifySheet({ eventId, open, onClose }: { eventId: number; open: boolean; onClose: () => void }) {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [send, pending] = useAction(() => api<{ sent: number }>("/organizer/notify", { body: { eventId, title, content } }), { refresh: false });
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="发布赛事通知"
      footer={
        <Button
          size="lg"
          className="w-full"
          loading={pending}
          disabled={!title || !content}
          onClick={async () => {
            const r = await send();
            if (r) {
              toast(`已通知 ${r.sent} 位报名用户`, "success");
              setTitle("");
              setContent("");
              onClose();
            }
          }}
        >
          发送给全部已报名用户
        </Button>
      }
    >
      <Field label="通知标题" inline={false}>
        <TextInput value={title} onChange={(e) => setTitle(e.target.value)} maxLength={30} counter placeholder="如：赛程调整通知" />
      </Field>
      <Field label="通知内容" inline={false}>
        <TextArea value={content} onChange={(e) => setContent(e.target.value)} maxLength={300} placeholder="请输入通知内容，将通过站内消息发送" />
      </Field>
    </Sheet>
  );
}

/* ───────── basic info form (新增赛事 / 编辑基础信息) ───────── */

export interface BasicValues {
  title: string;
  cover: string | null;
  sport: string;
  mode: string;
  realnameMode: string;
  province: string;
  city: string;
  district: string;
  venue: string;
  address: string;
  lat: string;
  lng: string;
  startAt: string | null;
  endAt: string | null;
  regStartAt: string | null;
  regEndAt: string | null;
}

export function EventBasicForm({ eventId, initial }: { eventId?: number; initial?: BasicValues }) {
  const router = useRouter();
  const [f, setF] = useState<BasicValues>(
    initial ?? { title: "", cover: null, sport: "basketball", mode: "compete", realnameMode: "idcard", province: "", city: "", district: "", venue: "", address: "", lat: "", lng: "", startAt: null, endAt: null, regStartAt: null, regEndAt: null },
  );
  const [t, setT] = useState({
    startAt: toCstInput(f.startAt),
    endAt: toCstInput(f.endAt),
    regStartAt: toCstInput(f.regStartAt),
    regEndAt: toCstInput(f.regEndAt),
  });
  const [locating, setLocating] = useState(false);
  const body = () => ({
    ...f,
    startAt: parseCstInput(t.startAt)?.toISOString() ?? null,
    endAt: parseCstInput(t.endAt)?.toISOString() ?? null,
    regStartAt: parseCstInput(t.regStartAt)?.toISOString() ?? null,
    regEndAt: parseCstInput(t.regEndAt)?.toISOString() ?? null,
  });
  const [save, pending] = useAction(
    () => (eventId ? api<{ id: number }>(`/organizer/events/${eventId}`, { method: "PUT", body: body() }) : api<{ id: number }>("/organizer/events", { body: body() })),
    { success: eventId ? "基础信息已保存" : "赛事已创建", refresh: false },
  );
  const complete = f.title.trim().length >= 2 && f.cover && f.province && f.city && t.startAt && t.endAt && t.regStartAt && t.regEndAt;
  const locate = () => {
    if (!navigator.geolocation) return toast("当前浏览器不支持定位", "error");
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setF((x) => ({ ...x, lat: p.coords.latitude.toFixed(4), lng: p.coords.longitude.toFixed(4) }));
        setLocating(false);
        toast("定位成功", "success");
      },
      () => {
        setLocating(false);
        toast("定位失败，请检查定位权限", "error");
      },
      { timeout: 8000 },
    );
  };
  return (
    <div className="space-y-3 px-3 pt-2 pb-28">
      <div className="relative overflow-hidden rounded-card bg-gradient-to-r from-brand-50 to-white p-4 ring-1 ring-brand-100">
        <p className="text-[17px] font-bold text-brand-500">📋 创建赛事主表</p>
        <p className="mt-1 max-w-[70%] text-xs leading-relaxed text-muted">保存后进入编辑总览，继续补充详情、票种库存和标签。</p>
        <Mascot size={72} className="absolute -right-1 -bottom-2" />
      </div>
      <div className="rounded-card bg-white px-4 py-2 shadow-card">
        <p className="flex items-center gap-2 pt-2 font-bold">
          <span className="h-4 w-1 rounded-full bg-brand-500" />
          赛事基础信息
        </p>
        <Field label="赛事名称" required>
          <TextInput value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={50} counter placeholder="请输入赛事名称" />
        </Field>
        <Field label="赛事封面" required hint="建议尺寸 750×422px，JPG/PNG，≤5MB">
          <ImagePicker value={f.cover ? [f.cover] : []} onChange={(v) => setF({ ...f, cover: v[0] ?? null })} tileClassName="h-24 w-40" label="上传封面" />
        </Field>
        <Field label="运动项目" required>
          <div className="flex flex-wrap gap-2">
            {Object.entries(SPORTS).map(([k, l]) => (
              <button key={k} type="button" onClick={() => setF({ ...f, sport: k })} className={cn("h-8 rounded-lg border px-3 text-[13px]", f.sport === k ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")}>
                {l}
              </button>
            ))}
          </div>
        </Field>
        <Field label="赛事类型" required>
          <Segmented
            value={f.mode}
            onChange={(v) => setF({ ...f, mode: v })}
            options={[
              { value: "watch", label: "观赛" },
              { value: "compete", label: "参赛" },
              { value: "mixed", label: "综合" },
            ]}
          />
        </Field>
        <Field label="实名认证" required>
          <Segmented
            size="sm"
            value={f.realnameMode}
            onChange={(v) => setF({ ...f, realnameMode: v })}
            options={[
              { value: "none", label: "不需要" },
              { value: "phone", label: "手机号" },
              { value: "idcard", label: "姓名身份证" },
              { value: "face", label: "人脸核验" },
            ]}
          />
        </Field>
        <Field label="地区选择" required>
          <div className="grid grid-cols-2 gap-2">
            <SelectInput value={f.province} onChange={(e) => setF({ ...f, province: e.target.value, city: PROVINCES[e.target.value]?.[0] ?? "" })}>
              <option value="">选择省份</option>
              {Object.keys(PROVINCES).map((p) => (
                <option key={p}>{p}</option>
              ))}
            </SelectInput>
            <SelectInput value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} disabled={!f.province}>
              <option value="">选择城市</option>
              {(PROVINCES[f.province] ?? []).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </SelectInput>
          </div>
        </Field>
        <Field label="区县/场馆">
          <div className="grid grid-cols-2 gap-2">
            <TextInput value={f.district} onChange={(e) => setF({ ...f, district: e.target.value })} placeholder="如：黄埔区" />
            <TextInput value={f.venue} onChange={(e) => setF({ ...f, venue: e.target.value })} placeholder="场馆名称" />
          </div>
        </Field>
        <Field label="详细地址">
          <TextInput value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} placeholder="请输入详细地址" />
        </Field>
        <Field label="经纬度定位">
          {f.lat ? (
            <div className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[13px]">
              <span className="text-emerald-600">● 已定位</span>
              <span className="text-muted">
                经度 {f.lng} · 纬度 {f.lat}
              </span>
              <button type="button" onClick={locate} className="ml-auto rounded border border-brand-300 px-2 py-0.5 text-xs text-brand-500">
                重新定位
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2 pt-2 text-[13px]">
              <span className="text-muted">📍 未定位</span>
              <Button variant="outline" size="xs" className="ml-auto" loading={locating} onClick={locate}>
                <LocateFixed size={13} /> 定位
              </Button>
            </div>
          )}
        </Field>
      </div>
      <div className="rounded-card bg-white px-4 py-2 shadow-card">
        <p className="flex items-center gap-2 pt-2 font-bold">
          <span className="h-4 w-1 rounded-full bg-brand-500" />
          时间设置
        </p>
        {(
          [
            ["startAt", "赛事开始时间"],
            ["endAt", "赛事结束时间"],
            ["regStartAt", "报名开始时间"],
            ["regEndAt", "报名结束时间"],
          ] as const
        ).map(([k, l]) => (
          <Field key={k} label={l} required>
            <input type="datetime-local" value={t[k]} onChange={(e) => setT({ ...t, [k]: e.target.value })} className={inputCls} />
          </Field>
        ))}
        <p className="mb-2 flex gap-2 rounded-lg bg-blue-50 p-2.5 text-[12px] leading-relaxed text-blue-700">
          <Info size={14} className="mt-0.5 shrink-0" />
          <span>
            1. 赛事结束时间必须晚于赛事开始时间；
            <br />
            2. 报名结束时间必须晚于报名开始时间且不能晚于赛事开始时间。
          </span>
        </p>
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
        <Button
          size="lg"
          className="w-full"
          loading={pending}
          disabled={!complete}
          onClick={async () => {
            const r = await save();
            if (r) {
              router.replace(`/organizer/events/${r.id}`);
              router.refresh();
            }
          }}
        >
          {eventId ? "保存基础信息" : "创建并继续完善"}
        </Button>
      </div>
    </div>
  );
}

/* ───────── detail form (编辑图文详情) ───────── */

export interface DetailValues {
  subtitle: string;
  notices: string[];
  intro: string;
  gallery: string[];
  disclaimer: string;
  forceReadSeconds: number;
  sponsors: Sponsor[];
  groups: EventGroup[];
  schedule: ScheduleItem[];
}

export function EventDetailForm({ eventId, initial }: { eventId: number; initial: DetailValues }) {
  const router = useRouter();
  const [f, setF] = useState(initial);
  const [save, pending] = useAction(
    () => api(`/organizer/events/${eventId}/detail`, { method: "PUT", body: { ...f, notices: f.notices.filter((n) => n.trim()), schedule: f.schedule.filter((s) => s.date && s.title) } }),
    { success: "图文详情已保存", refresh: false },
  );
  const Title = ({ n, t, extra }: { n: number; t: string; extra?: React.ReactNode }) => (
    <p className="mt-4 mb-2 flex items-center gap-2 font-bold first:mt-0">
      <span className="h-4 w-1 rounded-full bg-brand-500" /> {n}. {t}
      <span className="ml-auto">{extra}</span>
    </p>
  );
  return (
    <div className="px-3 pt-2 pb-28">
      <div className="rounded-card bg-white p-4 shadow-card">
        <Title n={1} t="购票须知" />
        {f.notices.map((n, i) => (
          <div key={i} className="mb-2 flex items-center gap-2">
            <GripVertical size={16} className="text-gray-300" />
            <TextInput value={n} onChange={(e) => setF({ ...f, notices: f.notices.map((x, j) => (j === i ? e.target.value : x)) })} maxLength={60} />
            <button onClick={() => setF({ ...f, notices: f.notices.filter((_, j) => j !== i) })} className="text-gray-400">
              <Trash2 size={16} />
            </button>
          </div>
        ))}
        <button onClick={() => setF({ ...f, notices: [...f.notices, ""] })} className="flex h-9 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 text-[13px] text-muted">
          <Plus size={14} /> 新增一条
        </button>

        <Title n={2} t="活动简介与详情" />
        <TextInput value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} maxLength={40} placeholder="副标题（选填），如：3×3 青少年篮球赛" className="mb-2" />
        <TextArea value={f.intro} onChange={(e) => setF({ ...f, intro: e.target.value })} maxLength={1000} className="h-44" placeholder="介绍赛事亮点、赛程与规则说明…" />

        <Title n={3} t="参赛组别" extra={<span className="text-xs font-normal text-muted">展示在详情页</span>} />
        {f.groups.map((g, i) => (
          <div key={i} className="mb-2 grid grid-cols-[64px_1fr_80px_24px] items-center gap-2">
            <TextInput value={g.code} onChange={(e) => setF({ ...f, groups: f.groups.map((x, j) => (j === i ? { ...x, code: e.target.value } : x)) })} placeholder="U10" maxLength={8} />
            <TextInput value={g.name} onChange={(e) => setF({ ...f, groups: f.groups.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)) })} placeholder="半场 3×3" maxLength={12} />
            <TextInput value={g.ages} onChange={(e) => setF({ ...f, groups: f.groups.map((x, j) => (j === i ? { ...x, ages: e.target.value } : x)) })} placeholder="9-10岁" maxLength={12} />
            <button onClick={() => setF({ ...f, groups: f.groups.filter((_, j) => j !== i) })} className="text-gray-400">
              <X size={16} />
            </button>
          </div>
        ))}
        <button onClick={() => setF({ ...f, groups: [...f.groups, { code: "", name: "", ages: "" }] })} className="flex h-9 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 text-[13px] text-muted">
          <Plus size={14} /> 新增组别
        </button>

        <Title n={4} t="赛程安排" />
        {f.schedule.map((s, i) => (
          <div key={i} className="mb-2 grid grid-cols-[140px_1fr_24px] items-center gap-2">
            <input type="date" value={s.date.slice(0, 10)} onChange={(e) => setF({ ...f, schedule: f.schedule.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)) })} className={inputCls} />
            <TextInput value={s.title} onChange={(e) => setF({ ...f, schedule: f.schedule.map((x, j) => (j === i ? { ...x, title: e.target.value } : x)) })} placeholder="开幕式 · 小组赛" maxLength={30} />
            <button onClick={() => setF({ ...f, schedule: f.schedule.filter((_, j) => j !== i) })} className="text-gray-400">
              <X size={16} />
            </button>
          </div>
        ))}
        <button onClick={() => setF({ ...f, schedule: [...f.schedule, { date: "", title: "" }] })} className="flex h-9 w-full items-center justify-center gap-1 rounded-lg border border-dashed border-gray-300 text-[13px] text-muted">
          <Plus size={14} /> 新增赛程
        </button>

        <Title n={5} t="详情图集" extra={<span className="text-xs font-normal text-muted">共 {f.gallery.length} 张</span>} />
        <ImagePicker value={f.gallery} onChange={(v) => setF({ ...f, gallery: v })} max={12} tileClassName="h-20 w-[31%]" />

        <Title n={6} t="赛事通用免责说明" />
        <TextArea value={f.disclaimer} onChange={(e) => setF({ ...f, disclaimer: e.target.value })} maxLength={1000} />

        <Title n={7} t="免责/协议强制阅读秒数" />
        <div className="grid grid-cols-5 gap-2">
          {[0, 5, 10, 15, 30].map((s) => (
            <button key={s} onClick={() => setF({ ...f, forceReadSeconds: s })} className={cn("h-9 rounded-lg border text-[13px]", f.forceReadSeconds === s ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")}>
              {s === 0 ? "不强制" : `${s} 秒`}
            </button>
          ))}
        </div>

        <Title
          n={8}
          t="赞助商卡片"
          extra={
            <button onClick={() => setF({ ...f, sponsors: [...f.sponsors, { name: "", level: "金牌", intro: "", url: "", enabled: true }] })} className="flex items-center gap-1 rounded-full border border-gray-200 px-2 py-1 text-xs font-normal">
              <Plus size={12} /> 新增赞助商
            </button>
          }
        />
        {f.sponsors.map((s, i) => {
          const upd = (patch: Partial<Sponsor>) => setF({ ...f, sponsors: f.sponsors.map((x, j) => (j === i ? { ...x, ...patch } : x)) });
          return (
            <div key={i} className="mb-3 rounded-xl bg-gray-50 p-3">
              <div className="flex items-center gap-2">
                <TextInput value={s.name} onChange={(e) => upd({ name: e.target.value })} placeholder="名称" maxLength={20} />
                <SelectInput value={s.level} onChange={(e) => upd({ level: e.target.value })} className="w-24">
                  {["冠名", "金牌", "银牌", "合作"].map((l) => (
                    <option key={l}>{l}</option>
                  ))}
                </SelectInput>
                <button onClick={() => setF({ ...f, sponsors: f.sponsors.filter((_, j) => j !== i) })} className="text-gray-400">
                  <X size={16} />
                </button>
              </div>
              <TextInput value={s.intro} onChange={(e) => upd({ intro: e.target.value })} placeholder="简介" maxLength={60} className="mt-2" />
              <div className="mt-2 flex items-center gap-2">
                <TextInput value={s.url ?? ""} onChange={(e) => upd({ url: e.target.value })} placeholder="链接（选填）" />
                <span className="shrink-0 text-xs text-muted">启用</span>
                <Switch checked={s.enabled} onChange={(v) => upd({ enabled: v })} />
              </div>
            </div>
          );
        })}
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5">
        <Button
          size="lg"
          className="w-full"
          loading={pending}
          onClick={async () => {
            if (await save()) {
              router.replace(`/organizer/events/${eventId}`);
              router.refresh();
            }
          }}
        >
          保存图文详情
        </Button>
      </div>
    </div>
  );
}

/* ───────── ticket type sheet (新增/编辑票种) ───────── */

export interface TicketTypeValues {
  id?: number;
  name: string;
  kind: string;
  mode: string;
  desc: string;
  price: number;
  quota: number;
  teamMin: number;
  teamMax: number;
  needQualification: boolean;
  qualificationReq: string;
  agreementEnabled: boolean;
  minAge: number | null;
  maxAge: number | null;
  gender: string;
  extraFields: ExtraField[];
  refundRule: RefundRule;
  settleTrigger: string;
  settleDays: number;
  sort: number;
  sold?: number;
}

const EMPTY_TT: TicketTypeValues = {
  name: "",
  kind: "athlete",
  mode: "individual",
  desc: "",
  price: 0,
  quota: 100,
  teamMin: 3,
  teamMax: 4,
  needQualification: false,
  qualificationReq: "",
  agreementEnabled: true,
  minAge: null,
  maxAge: null,
  gender: "any",
  extraFields: [],
  refundRule: { type: "before_deadline", ratio: 80, hours: 24 },
  settleTrigger: "deadline",
  settleDays: 7,
  sort: 10,
};

export function TicketTypeSheet({ eventId, value, open, onClose }: { eventId: number; value?: TicketTypeValues; open: boolean; onClose: () => void }) {
  const [f, setF] = useState<TicketTypeValues>(value ?? EMPTY_TT);
  const [priceText, setPriceText] = useState(value ? String(value.price / 100) : "");
  const [newField, setNewField] = useState("");
  const [save, pending] = useAction(
    () => {
      const body = { ...f, price: Math.round(Number(priceText || 0) * 100), desc: f.desc || undefined, qualificationReq: f.qualificationReq || undefined };
      delete (body as { id?: number }).id;
      delete (body as { sold?: number }).sold;
      return value?.id ? api(`/organizer/events/${eventId}/ticket-types/${value.id}`, { method: "PUT", body }) : api(`/organizer/events/${eventId}/ticket-types`, { body });
    },
    { success: "票种已保存" },
  );
  const R = f.refundRule;
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={value?.id ? "编辑票种" : "新增票种"}
      footer={
        <Button size="lg" className="w-full" loading={pending} disabled={!f.name || priceText === ""} onClick={async () => (await save()) && onClose()}>
          保存票种库存
        </Button>
      }
    >
      <Field label="票种名称" required>
        <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} maxLength={30} counter placeholder="如：U10 半场 3×3 组" />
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
        <TextInput value={f.desc} onChange={(e) => setF({ ...f, desc: e.target.value })} maxLength={20} placeholder="如：含参赛权益包（选填）" />
      </Field>
      <Field label="报名费（元）" required>
        <TextInput value={priceText} inputMode="decimal" onChange={(e) => setPriceText(e.target.value.replace(/[^\d.]/g, ""))} placeholder="请输入报名费" />
      </Field>
      <Field label="名额上限" required hint={value?.sold ? `已售 ${value.sold}，名额不能低于已售；0 表示不限` : "0 表示不限名额，库存将自动同步"}>
        <Stepper value={f.quota} onChange={(v) => setF({ ...f, quota: v })} min={0} max={100000} step={10} />
      </Field>
      {f.mode === "team" && (
        <>
          <Field label="团队最少人数" required>
            <Stepper value={f.teamMin} onChange={(v) => setF({ ...f, teamMin: v, teamMax: Math.max(v, f.teamMax) })} min={2} max={20} />
          </Field>
          <Field label="团队最多人数" required>
            <Stepper value={f.teamMax} onChange={(v) => setF({ ...f, teamMax: v })} min={f.teamMin} max={20} />
          </Field>
        </>
      )}
      <div className="flex items-center justify-between py-2.5">
        <span className="text-[14px]">资质审核</span>
        <Switch checked={f.needQualification} onChange={(v) => setF({ ...f, needQualification: v })} />
      </div>
      {f.needQualification && (
        <Field label="资审要求" required>
          <TextArea value={f.qualificationReq} onChange={(e) => setF({ ...f, qualificationReq: e.target.value })} maxLength={200} className="h-20" placeholder="如：需上传学生证、监护人同意书、健康承诺书" />
        </Field>
      )}
      <div className="flex items-center justify-between py-2.5">
        <span className="text-[14px]">参赛协议</span>
        <Switch checked={f.agreementEnabled} onChange={(v) => setF({ ...f, agreementEnabled: v })} />
      </div>
      {!f.agreementEnabled && <p className="rounded-lg bg-gray-50 px-3 py-2 text-xs text-muted">ⓘ 当前票种不要求报名用户确认协议</p>}

      <p className="mt-3 mb-1 font-semibold">报名限制</p>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="mb-1 text-muted">最小年龄</p>
          <Stepper value={f.minAge ?? 0} onChange={(v) => setF({ ...f, minAge: v || null })} min={0} max={100} className="w-full [&_input]:flex-1" />
        </div>
        <div>
          <p className="mb-1 text-muted">最大年龄（0=不限）</p>
          <Stepper value={f.maxAge ?? 0} onChange={(v) => setF({ ...f, maxAge: v || null })} min={0} max={100} className="w-full [&_input]:flex-1" />
        </div>
        <div>
          <p className="mb-1 text-muted">性别限制</p>
          <SelectInput value={f.gender} onChange={(e) => setF({ ...f, gender: e.target.value })} className="h-9">
            <option value="any">不限</option>
            <option value="male">男</option>
            <option value="female">女</option>
          </SelectInput>
        </div>
      </div>

      <p className="mt-4 mb-2 font-semibold">附加报名字段</p>
      <div className="space-y-1.5">
        {f.extraFields.map((x, i) => (
          <div key={i} className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[13px]">
            <GripVertical size={14} className="text-gray-300" />
            {x.name}
            <button
              onClick={() => setF({ ...f, extraFields: f.extraFields.map((y, j) => (j === i ? { ...y, required: !y.required } : y)) })}
              className={cn("rounded px-1.5 text-[11px]", x.required ? "bg-brand-50 text-brand-500" : "bg-gray-200 text-gray-500")}
            >
              {x.required ? "必填" : "选填"}
            </button>
            <button onClick={() => setF({ ...f, extraFields: f.extraFields.filter((_, j) => j !== i) })} className="ml-auto text-gray-400">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
        <div className="flex gap-2">
          <TextInput value={newField} onChange={(e) => setNewField(e.target.value)} maxLength={10} placeholder="如：学校名称" />
          <Button
            variant="outline"
            className="shrink-0 rounded-lg"
            disabled={!newField.trim()}
            onClick={() => {
              setF({ ...f, extraFields: [...f.extraFields, { name: newField.trim(), required: true }] });
              setNewField("");
            }}
          >
            <Plus size={14} /> 添加字段
          </Button>
        </div>
      </div>

      <p className="mt-4 mb-2 font-semibold">退款规则</p>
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
        <div className="mt-2 grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="mb-1 text-muted">退款比例 %</p>
            <Stepper value={R.ratio} onChange={(v) => setF({ ...f, refundRule: { ...R, ratio: v } })} min={0} max={100} step={5} className="w-full [&_input]:flex-1" />
          </div>
          {R.type === "before_start" && (
            <div>
              <p className="mb-1 text-muted">开赛前小时数</p>
              <Stepper value={R.hours ?? 24} onChange={(v) => setF({ ...f, refundRule: { ...R, hours: v } })} min={1} max={720} className="w-full [&_input]:flex-1" />
            </div>
          )}
        </div>
      )}

      <p className="mt-4 mb-2 font-semibold">分账设置</p>
      <div className="grid grid-cols-3 gap-2 text-xs">
        <div>
          <p className="mb-1 text-muted">分账触发</p>
          <SelectInput value={f.settleTrigger} onChange={(e) => setF({ ...f, settleTrigger: e.target.value })} className="h-9">
            <option value="deadline">报名截止后</option>
            <option value="verify">核销触发</option>
          </SelectInput>
        </div>
        <div>
          <p className="mb-1 text-muted">结算周期</p>
          <SelectInput value={String(f.settleDays)} onChange={(e) => setF({ ...f, settleDays: Number(e.target.value) })} className="h-9">
            {[3, 7, 15, 30].map((d) => (
              <option key={d} value={d}>
                {d} 天
              </option>
            ))}
          </SelectInput>
        </div>
        <div>
          <p className="mb-1 text-muted">排序值</p>
          <Stepper value={f.sort} onChange={(v) => setF({ ...f, sort: v })} min={0} max={999} className="w-full [&_input]:flex-1" />
        </div>
      </div>
      <p className="mt-2 mb-3 text-[11px] text-muted">分账将在触发条件满足后完成对应金额的分配，结算周期结束后可进行提现。</p>
    </Sheet>
  );
}

/* ───────── tags sheet ───────── */

export function TagsSheet({ eventId, value, options, open, onClose }: { eventId: number; value: string[]; options: string[]; open: boolean; onClose: () => void }) {
  const [sel, setSel] = useState(value);
  const [save, pending] = useAction(() => api(`/organizer/events/${eventId}/tags`, { method: "PUT", body: { tags: sel } }), { success: "标签已保存" });
  const all = [...new Set([...(options.length ? options : EVENT_TAG_PRESETS), ...value])];
  return (
    <Sheet
      open={open}
      onClose={onClose}
      footer={
        <Button size="lg" className="w-full" loading={pending} onClick={async () => (await save()) && onClose()}>
          保存标签
        </Button>
      }
    >
      <div className="flex items-center gap-3 pt-2 pb-4">
        <Mascot size={64} />
        <div>
          <p className="text-[20px] font-black">选择赛事标签</p>
          <p className="text-xs text-muted">可多选（最多 8 个），将用于展示赛事特点与卖点</p>
        </div>
      </div>
      <div className="grid grid-cols-3 gap-2.5">
        {all.map((t) => {
          const on = sel.includes(t);
          return (
            <button
              key={t}
              onClick={() => setSel(on ? sel.filter((x) => x !== t) : sel.length >= 8 ? (toast("最多选择 8 个标签"), sel) : [...sel, t])}
              className={cn("flex h-12 items-center justify-center gap-1 rounded-xl text-[14px] font-semibold", on ? "bg-brand-gradient text-white shadow-float" : "bg-gray-50 text-gray-600 ring-1 ring-gray-200")}
            >
              {t} {on && "✓"}
            </button>
          );
        })}
      </div>
      <p className="mt-4 mb-2 flex gap-2 rounded-xl bg-brand-50 p-3 text-xs text-gray-600">
        <Info size={14} className="shrink-0 text-brand-500" /> 标签用于首页、列表、详情页展示赛事卖点，帮助更多人发现你的赛事
      </p>
    </Sheet>
  );
}

/* ───────── event product sheet (新增/编辑带货商品) ───────── */

export interface EventProductValues {
  id?: number;
  spuId: string;
  skuId: string;
  commissionRate: number;
  sort: number;
  ruleSnapshot: string;
  enabled: boolean;
}

export function EventProductSheet({ eventId, value, open, onClose }: { eventId: number; value?: EventProductValues; open: boolean; onClose: () => void }) {
  const [f, setF] = useState<EventProductValues>(value ?? { spuId: "", skuId: "0", commissionRate: 10, sort: 10, ruleSnapshot: "", enabled: true });
  const [save, pending] = useAction(
    () => {
      const body = { spuId: f.spuId, skuId: f.skuId, commissionRate: f.commissionRate, sort: f.sort, ruleSnapshot: f.ruleSnapshot, enabled: f.enabled };
      return value?.id ? api(`/organizer/events/${eventId}/products/${value.id}`, { method: "PUT", body }) : api(`/organizer/events/${eventId}/products`, { body });
    },
    { success: "带货商品已保存" },
  );
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={value?.id ? "编辑带货商品" : "新增带货商品"}
      footer={
        <Button size="lg" className="w-full" loading={pending} disabled={!f.spuId || !f.ruleSnapshot} onClick={async () => (await save()) && onClose()}>
          保存商品
        </Button>
      }
    >
      <Field label="SPU ID" required inline={false} hint="填写商城商品 ID（如 5）即可自动关联商城商品">
        <TextInput value={f.spuId} onChange={(e) => setF({ ...f, spuId: e.target.value })} placeholder="请输入 SPU ID" />
      </Field>
      <Field label="SKU ID" required inline={false} hint="0 表示按 SPU">
        <TextInput value={f.skuId} onChange={(e) => setF({ ...f, skuId: e.target.value })} placeholder="请输入 SKU ID" />
      </Field>
      <Field label="佣金比例（%）" required inline={false}>
        <Stepper value={f.commissionRate} onChange={(v) => setF({ ...f, commissionRate: v })} min={0} max={50} />
      </Field>
      <Field label="排序值" required inline={false}>
        <Stepper value={f.sort} onChange={(v) => setF({ ...f, sort: v })} min={0} max={999} />
      </Field>
      <Field label="佣金规则快照" required inline={false}>
        <TextArea value={f.ruleSnapshot} onChange={(e) => setF({ ...f, ruleSnapshot: e.target.value })} maxLength={500} placeholder="请填写佣金规则快照" />
      </Field>
      <div className="flex items-center justify-between py-3">
        <div>
          <p className="text-[14px]">启停状态</p>
          <p className="text-xs text-muted">关闭后，商品不会在前端展示与参与计算</p>
        </div>
        <Switch checked={f.enabled} onChange={(v) => setF({ ...f, enabled: v })} />
      </div>
    </Sheet>
  );
}

/* ───────── registration actions (报名管理) ───────── */

export function RegistrationActions({ orderId, audit, status, ticketCode }: { orderId: number; audit: string; status: string; ticketCode?: string }) {
  const [approve, approving] = useAction(() => api(`/organizer/orders/${orderId}/audit`, { body: { approve: true } }), { success: "已审核通过" });
  const [reject, rejecting] = useAction((reason: string) => api(`/organizer/orders/${orderId}/audit`, { body: { approve: false, reason } }), { success: "已驳回并全额退款" });
  const [refund, refunding] = useAction((action: "approve" | "reject") => api(`/organizer/orders/${orderId}/refund`, { body: { action } }), { success: "退款已处理" });
  if (audit === "pending" && status === "paid") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <Button variant="green" size="sm" className="rounded-lg" loading={approving} onClick={() => approve()}>
          ✓ 审核通过
        </Button>
        <Button
          variant="danger"
          size="sm"
          className="rounded-lg"
          loading={rejecting}
          onClick={async () => {
            const reason = await promptDialog("驳回后将自动全额退款，请填写驳回原因", "如：年龄不符合组别要求");
            if (reason !== null) await reject(reason || "资质不符合要求");
          }}
        >
          ⊗ 驳回
        </Button>
      </div>
    );
  }
  if (status === "refunding") {
    return (
      <div className="grid grid-cols-2 gap-2">
        <Button variant="outline" size="sm" className="rounded-lg" loading={refunding} onClick={async () => (await confirmDialog("同意该退款申请？")) && refund("approve")}>
          同意退款
        </Button>
        <Button variant="ghost" size="sm" className="rounded-lg" onClick={async () => (await confirmDialog("拒绝该退款申请？")) && refund("reject")}>
          拒绝
        </Button>
      </div>
    );
  }
  if (status === "paid") {
    return (
      <div className="grid grid-cols-2 gap-2">
        {ticketCode ? (
          <Button variant="outline" size="sm" className="rounded-lg" onClick={() => toast(`票号：${ticketCode}`)}>
            查看电子票
          </Button>
        ) : (
          <span />
        )}
        <Button
          variant="ghost"
          size="sm"
          className="rounded-lg border-orange-300 text-orange-500"
          loading={refunding}
          onClick={async () => (await confirmDialog("主动为该订单全额退款？", { danger: true })) && refund("approve")}
        >
          退款处理
        </Button>
      </div>
    );
  }
  return null;
}
