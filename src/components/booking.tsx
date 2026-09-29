"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AlertCircle, CheckCircle2, ChevronRight, CircleCheck, Clock, FileCheck2, Info, Loader2, ShieldCheck, TicketPercent, UserCog, UserRound } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Countdown, Sheet, Stepper, TextInput, toast, useAction } from "./client";
import { Badge, Img, Price, cn } from "./ui";
import { Mascot } from "./mascot";
import { GENDER_LIMITS, PARTICIPANT_VERIFY, RELATIONS, TICKET_KINDS, type GenderLimit, type ParticipantVerify, type Relation, type TicketKind } from "@/shared/constants";
import { fmt, fmtRange, yuan } from "@/shared/format";
import type { ExtraField, RefundRule } from "@/shared/types";

const KIND_EMOJI: Record<string, string> = { athlete: "🏀", audience: "🎫", family: "👨‍👧", vip: "👑" };

/* ───────────────────────── 组别票种 ───────────────────────── */

interface TT {
  id: number;
  name: string;
  kind: string;
  mode: string;
  desc: string | null;
  price: number;
  quota: number;
  stock: number;
  teamMin: number;
  teamMax: number;
  minAge: number | null;
  maxAge: number | null;
  gender: string;
  needQualification: boolean;
  agreementEnabled: boolean;
  saleStartAt: string | null;
  saleEndAt: string | null;
}

export function nextStepHref(eventId: number, t: Pick<TT, "id" | "kind" | "mode" | "agreementEnabled">, realname: string) {
  const needPeople = realname === "idcard" || realname === "face" || t.mode === "team" || t.kind === "athlete";
  if (t.agreementEnabled && (t.kind === "athlete" || t.kind === "family")) return `/events/${eventId}/agreement?tt=${t.id}`;
  return needPeople ? `/events/${eventId}/participants?tt=${t.id}` : `/events/${eventId}/confirm?tt=${t.id}`;
}

export function TicketTypePicker({ eventId, types, initial, purchasable, realname }: { eventId: number; types: TT[]; initial?: number; purchasable: boolean; realname: string }) {
  const router = useRouter();
  const [tab, setTab] = useState<"all" | "athlete" | "audience">("all");
  const available = (t: TT) => t.stock > 0 && (!t.saleEndAt || new Date(t.saleEndAt).getTime() > Date.now()) && (!t.saleStartAt || new Date(t.saleStartAt).getTime() <= Date.now());
  const [sel, setSel] = useState<number | undefined>(() => {
    const init = types.find((t) => t.id === initial && available(t));
    return init?.id ?? types.find(available)?.id;
  });
  const list = types.filter((t) => (tab === "all" ? true : tab === "athlete" ? t.kind === "athlete" || t.kind === "family" : t.kind === "audience" || t.kind === "vip"));
  const chosen = types.find((t) => t.id === sel);
  return (
    <>
      <div className="mx-3 mt-2 flex rounded-t-2xl bg-white px-2">
        {(
          [
            ["all", "全部"],
            ["athlete", "报名票"],
            ["audience", "观众票"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("relative flex-1 py-3 text-[15px]", tab === k ? "font-bold text-brand-500" : "text-gray-500")}>
            {l}
            {tab === k && <span className="absolute bottom-1 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-brand-500" />}
          </button>
        ))}
      </div>
      <div className="space-y-2.5 px-3 pt-1">
        {list.map((t) => {
          const ok = available(t);
          const on = sel === t.id;
          const unit = t.mode === "team" ? "/队" : t.kind === "family" ? "/组" : "/人";
          return (
            <button
              key={t.id}
              disabled={!ok}
              onClick={() => setSel(t.id)}
              className={cn("flex w-full items-start gap-3 rounded-card bg-white p-3.5 text-left shadow-card ring-1 transition", on ? "ring-2 ring-brand-400" : "ring-transparent", !ok && "opacity-60")}
            >
              <span className={cn("mt-5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", on ? "border-brand-500 bg-brand-500 text-white" : "border-gray-300")}>
                {on && <CheckCircle2 size={14} />}
              </span>
              <span className={cn("flex h-14 w-14 shrink-0 items-center justify-center rounded-full text-2xl", ok ? "bg-brand-50" : "bg-gray-100 grayscale")}>{KIND_EMOJI[t.kind]}</span>
              <span className="min-w-0 flex-1">
                <span className="flex items-start justify-between gap-2">
                  <span className="text-[15px] font-bold">{t.name}</span>
                  <Price cents={t.price} suffix={unit} className={!ok ? "text-gray-400" : ""} />
                </span>
                <span className="mt-1.5 flex flex-wrap gap-1">
                  <Badge tone="gray">{t.mode === "team" ? "团队票" : "个人票"}</Badge>
                  <Badge tone="gray">{t.minAge != null || t.maxAge != null ? `${t.minAge ?? 0}-${t.maxAge ?? "∞"}岁` : "不限年龄"}</Badge>
                  <Badge tone="gray">{t.gender === "any" ? "不限性别" : `限${GENDER_LIMITS[t.gender as GenderLimit]}`}</Badge>
                  {t.mode === "team" && <Badge tone="gray">{`${t.teamMin}-${t.teamMax}人队`}</Badge>}
                  {t.desc && <Badge tone="brand">{t.desc}</Badge>}
                </span>
                <span className="mt-2 flex items-center justify-between text-xs text-muted">
                  <span className="flex items-center gap-2 whitespace-nowrap">
                    <span className="flex items-center gap-1">
                      <UserRound size={12} />
                      名额 {t.quota || "不限"}
                    </span>
                    <span className={cn("flex items-center gap-1", ok && "text-brand-500")}>
                      剩余 {t.quota === 0 ? "充足" : t.stock}
                    </span>
                  </span>
                  <span className="flex gap-1">
                    {t.needQualification && <Badge tone="orange">需资审</Badge>}
                    {ok ? <Badge tone="green">可报名</Badge> : <Badge tone="gray">{t.stock <= 0 ? "已售罄" : "未在售"}</Badge>}
                  </span>
                </span>
                {t.saleStartAt && (
                  <span className="mt-1.5 flex items-center gap-1 text-[11px] text-muted">
                    <Clock size={11} /> 售卖时间 {fmt(t.saleStartAt, "YYYY.MM.DD HH:mm")} - {fmt(t.saleEndAt, "YYYY.MM.DD HH:mm")}
                  </span>
                )}
              </span>
            </button>
          );
        })}
        <Link href={`/events/${eventId}/agreement?view=1`} className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-2.5 text-[13px] text-amber-700">
          <ShieldCheck size={16} />
          报名前需阅读并同意参赛协议
          <span className="ml-auto flex items-center text-xs">
            查看协议 <ChevronRight size={14} />
          </span>
        </Link>
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
        <Button size="lg" className="w-full" disabled={!purchasable || !chosen} onClick={() => chosen && router.push(nextStepHref(eventId, chosen, realname))}>
          {!purchasable ? "当前不在报名时间" : chosen ? `下一步 · ${chosen.mode === "team" || chosen.kind === "athlete" ? "选择报名者" : "确认订单"}` : "请选择票种"}
        </Button>
      </div>
    </>
  );
}

/* ───────────────────────── 参赛协议（强制阅读） ───────────────────────── */

export function AgreementReader({ eventId, ticketTypeId, seconds, title }: { eventId: number; ticketTypeId: number; seconds: number; title: string }) {
  const router = useRouter();
  const [left, setLeft] = useState(seconds);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (left <= 0) return;
    const t = setTimeout(() => setLeft((v) => v - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  return (
    <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 space-y-2 bg-white px-4 pt-3 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
      <p className="flex items-center justify-center gap-1 text-xs text-brand-500">
        <AlertCircle size={13} /> 阅读同意后才可继续报名
      </p>
      <label className="flex items-center gap-2 text-[13px]">
        <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="h-4 w-4 shrink-0 accent-brand-500" />
        <span>
          我已阅读并同意<span className="text-brand-500">《{title}》</span>
        </span>
      </label>
      <Button size="lg" className="w-full" disabled={left > 0 || !checked} onClick={() => router.push(`/events/${eventId}/participants?tt=${ticketTypeId}&agreed=1`)}>
        {left > 0 ? `请阅读协议（${left}s）` : "同意并继续报名"}
      </Button>
    </div>
  );
}

/* ───────────────────────── 选择报名者 ───────────────────────── */

interface Person {
  id: number;
  name: string;
  idNoMasked: string;
  phone: string;
  relation: string;
  isDefault: boolean;
  verifyStatus: string;
  gender: string;
  ineligible: string | null;
}

const maskPhone = (p: string) => `${p.slice(0, 3)}****${p.slice(-4)}`;
const maskN = (n: string) => ([...n].length <= 2 ? `${[...n][0]}*` : [...n][0] + "*".repeat([...n].length - 2) + [...n].slice(-1));

export function ParticipantPicker({
  eventId,
  ticketTypeId,
  agreed,
  min,
  max,
  people,
  verified,
  needRealname,
}: {
  eventId: number;
  ticketTypeId: number;
  agreed: boolean;
  min: number;
  max: number;
  people: Person[];
  verified: boolean;
  needRealname: boolean;
}) {
  const router = useRouter();
  const selectable = (p: Person) => p.verifyStatus === "verified" && !p.ineligible;
  const [sel, setSel] = useState<number[]>(() => people.filter((p) => p.isDefault && selectable(p)).map((p) => p.id).slice(0, max));
  const toggle = (p: Person) => {
    if (!selectable(p)) {
      toast(p.ineligible ?? `${p.name} ${PARTICIPANT_VERIFY[p.verifyStatus as ParticipantVerify]}，暂不可选`, "error");
      return;
    }
    setSel((s) => (s.includes(p.id) ? s.filter((x) => x !== p.id) : s.length >= max ? (toast(`最多选择 ${max} 人`), s) : [...s, p.id]));
  };
  const blocked = needRealname && !verified;
  return (
    <div className="space-y-3 px-3 pt-2">
      {blocked ? (
        <Link href={`/me/verify?next=${encodeURIComponent(`/events/${eventId}/participants?tt=${ticketTypeId}&agreed=${agreed ? 1 : ""}`)}`} className="flex items-center gap-2 rounded-xl bg-amber-50 px-3 py-3 text-[13px] text-amber-700 ring-1 ring-amber-200">
          <AlertCircle size={16} />
          该赛事需实名认证，请先完成账号实名认证
          <ChevronRight size={15} className="ml-auto" />
        </Link>
      ) : (
        <div className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-3 text-[13px] text-emerald-700 ring-1 ring-emerald-200">
          <ShieldCheck size={16} />
          {verified ? "当前账号已完成实名认证，可直接选择报名者。" : "当前赛事无需实名，可直接选择报名者。"}
        </div>
      )}
      <div className="flex items-end justify-between px-1">
        <p>
          <span className="text-[16px] font-bold">请选择报名者</span>
          <span className="ml-2 text-xs text-muted">{max > 1 ? `可多选，最多 ${max} 人` : "单选"}</span>
        </p>
        <p className="text-sm">
          已选 <span className="font-bold text-brand-500">{sel.length}</span>/{max} 人
        </p>
      </div>
      {people.map((p) => {
        const on = sel.includes(p.id);
        const ok = selectable(p);
        return (
          <button key={p.id} onClick={() => toggle(p)} className={cn("flex w-full items-center gap-3 rounded-card bg-white p-3.5 text-left shadow-card ring-1", on ? "ring-brand-300" : "ring-transparent")}>
            <span className={cn("flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2", on ? "border-brand-500 bg-brand-500 text-white" : ok ? "border-gray-300" : "border-gray-200 bg-gray-100")}>
              {on && <CircleCheck size={16} />}
            </span>
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-brand-50 text-lg">{p.gender === "female" ? "👧" : "👦"}</span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5">
                <span className="text-[16px] font-bold">{maskN(p.name)}</span>
                <Badge tone={p.relation === "self" ? "brand" : p.relation === "family" ? "purple" : "blue"}>{RELATIONS[p.relation as Relation]}</Badge>
                {p.isDefault && <Badge tone="orange">默认</Badge>}
              </span>
              <span className="mt-1 block text-xs text-muted">身份证 {p.idNoMasked}</span>
              <span className="block text-xs text-muted">手机号 {maskPhone(p.phone)}</span>
              {p.ineligible && <span className="mt-1 block text-xs text-orange-500">{p.ineligible}</span>}
            </span>
            <span
              className={cn(
                "flex shrink-0 items-center gap-1 text-[13px]",
                p.verifyStatus === "verified" ? "text-emerald-600" : p.verifyStatus === "verifying" ? "text-orange-500" : "text-red-500",
              )}
            >
              {p.verifyStatus === "verified" ? <ShieldCheck size={15} /> : <Clock size={15} />}
              {PARTICIPANT_VERIFY[p.verifyStatus as ParticipantVerify]}
            </span>
          </button>
        );
      })}
      <Link href={`/me/participants?next=${encodeURIComponent(`/events/${eventId}/participants?tt=${ticketTypeId}&agreed=${agreed ? 1 : ""}`)}`} className="flex items-center gap-3 rounded-card bg-white p-4 shadow-card">
        <UserCog size={20} />
        <span className="font-semibold">管理报名人</span>
        <span className="text-xs text-muted">新增、编辑或删除报名人档案</span>
        <ChevronRight size={16} className="ml-auto text-gray-300" />
      </Link>
      <div className="flex gap-3 rounded-card bg-brand-50/60 p-4 text-[12px] leading-relaxed text-gray-600">
        <Info size={16} className="mt-0.5 shrink-0 text-brand-500" />
        <div>
          <p className="font-semibold text-ink">当前订单链路暂未采集以下信息</p>
          资质附件（如学生证、户口本等）、紧急联系人等字段，前端仅预留展示，后续将按赛事要求补充采集。
        </div>
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
        <Button
          size="lg"
          className="w-full"
          disabled={blocked || sel.length < min}
          onClick={() => router.push(`/events/${eventId}/confirm?tt=${ticketTypeId}&p=${sel.join(",")}&agreed=${agreed ? 1 : ""}`)}
        >
          {sel.length < min ? `请至少选择 ${min} 人` : "下一步 · 确认订单"}
        </Button>
      </div>
    </div>
  );
}

/* ───────────────────────── 确认订单 ───────────────────────── */

interface ConfirmProps {
  event: { id: number; title: string; cover: string | null; startAt: string | null; endAt: string | null; venue: string };
  tt: {
    id: number;
    name: string;
    kind: string;
    mode: string;
    price: number;
    stock: number;
    needQualification: boolean;
    qualificationReq: string | null;
    agreementEnabled: boolean;
    extraFields: ExtraField[];
    refundLines: string[];
    refundRule: RefundRule;
    regEnd: string | null;
  };
  agreed: boolean;
  people: { id: number; name: string; idNoMasked: string; age: number | null; gender: string; relation: string }[];
  coupons: { id: number; title: string; amount: number; minSpend: number; expireAt: string }[];
  buyer: { name: string; phone: string };
}

export function ConfirmOrderForm({ event, tt, agreed: agreedInit, people, coupons, buyer }: ConfirmProps) {
  const router = useRouter();
  const isTeam = tt.mode === "team";
  const [qty, setQty] = useState(people.length || 1);
  const quantity = isTeam ? 1 : people.length || qty;
  const amount = tt.price * quantity;
  const usable = coupons.filter((c) => c.minSpend <= amount);
  const best = usable.sort((a, b) => b.amount - a.amount)[0];
  const [couponId, setCouponId] = useState<number | null>(best?.id ?? null);
  const coupon = usable.find((c) => c.id === couponId);
  const discount = coupon ? Math.min(coupon.amount, amount) : 0;
  const pay = amount - discount;
  const minorsOnly = people.length > 0 && people.every((p) => p.relation !== "self" && (p.age ?? 99) < 18);
  const identities = tt.kind === "athlete" ? (["athlete", "parent"] as const) : (["audience"] as const);
  const [identity, setIdentity] = useState<"athlete" | "audience" | "parent">(tt.kind === "athlete" ? (minorsOnly ? "parent" : "athlete") : "audience");
  const [teamName, setTeamName] = useState("");
  const [remark, setRemark] = useState("");
  const [extra, setExtra] = useState<Record<string, string>>({});
  const [agreed, setAgreed] = useState(agreedInit);
  const [couponOpen, setCouponOpen] = useState(false);
  const fields = tt.extraFields.filter((f) => f.name !== "队伍名称");
  const [submit, pending] = useAction(
    () =>
      api<{ id: number }>("/orders", {
        body: {
          eventId: event.id,
          ticketTypeId: tt.id,
          participantIds: people.map((p) => p.id),
          quantity,
          identity,
          teamName: isTeam ? teamName : undefined,
          remark,
          extra,
          couponId: couponId ?? undefined,
          agreed,
        },
      }),
    { refresh: false },
  );

  return (
    <div className="space-y-3 px-3 pt-2">
      <div className="flex gap-3 rounded-card bg-white p-3 shadow-card">
        <Img src={event.cover} className="h-[76px] w-[76px] shrink-0 rounded-xl" />
        <div className="min-w-0 space-y-1">
          <h2 className="line-clamp-2 text-[15px] font-bold">{event.title}</h2>
          <p className="text-xs text-muted">🕘 {fmtRange(event.startAt, event.endAt)}</p>
          <p className="truncate text-xs text-muted">📍 {event.venue}</p>
        </div>
      </div>

      {tt.kind === "athlete" && (
        <div className="rounded-card bg-white p-4 shadow-card">
          <h3 className="mb-3 font-bold">选择参与身份</h3>
          <div className="grid grid-cols-2 gap-2">
            {identities.map((k) => (
              <button
                key={k}
                onClick={() => setIdentity(k)}
                className={cn("flex h-12 items-center justify-center gap-2 rounded-xl border text-[14px]", identity === k ? "border-brand-400 bg-brand-50 font-semibold text-brand-600" : "border-gray-200")}
              >
                <Mascot size={26} />
                {k === "athlete" ? "运动员" : "家长代报名"}
                {identity === k && <CheckCircle2 size={16} className="text-brand-500" />}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="rounded-card bg-white p-4 shadow-card">
        <h3 className="flex items-center gap-2 font-bold">
          <span className="h-4 w-1 rounded-full bg-brand-500" />
          订单信息
        </h3>
        <dl className="mt-3 space-y-2.5 text-[14px]">
          <div className="flex justify-between">
            <dt className="text-muted">票种</dt>
            <dd className="font-medium">
              {tt.name} <Badge tone="blue">{TICKET_KINDS[tt.kind as TicketKind]}</Badge>
            </dd>
          </div>
          <div className="flex items-center justify-between">
            <dt className="text-muted">购买数量</dt>
            <dd>{isTeam || people.length ? quantity : <Stepper value={qty} min={1} max={Math.min(10, tt.stock)} onChange={setQty} />}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted">单价</dt>
            <dd className="font-semibold text-brand-500">¥{yuan(tt.price)}</dd>
          </div>
        </dl>
        {isTeam && (
          <div className="mt-3 flex items-center gap-3">
            <span className="w-16 shrink-0 text-[14px] text-muted">团队名称</span>
            <div className="flex-1">
              <TextInput value={teamName} onChange={(e) => setTeamName(e.target.value)} maxLength={20} counter placeholder="请输入团队名称" />
            </div>
          </div>
        )}
        {fields.map((f) => (
          <div key={f.name} className="mt-3 flex items-center gap-3">
            <span className="w-16 shrink-0 text-[14px] text-muted">
              {f.required && <span className="text-brand-500">*</span>}
              {f.name}
            </span>
            <div className="flex-1">
              <TextInput value={extra[f.name] ?? ""} onChange={(e) => setExtra({ ...extra, [f.name]: e.target.value })} maxLength={40} placeholder={`请输入${f.name}`} />
            </div>
          </div>
        ))}
        <div className="mt-3 flex items-center gap-3">
          <span className="w-16 shrink-0 text-[14px] text-muted">备注</span>
          <div className="flex-1">
            <TextInput value={remark} onChange={(e) => setRemark(e.target.value)} maxLength={50} counter placeholder="选填，如：请安排同场次" />
          </div>
        </div>
        {people.length > 0 && (
          <div className="mt-4 border-t border-line pt-3">
            <p className="mb-2 text-[14px] font-semibold">已选报名者（{people.length}人）</p>
            {people.map((p, i) => (
              <div key={p.id} className="flex items-center gap-2 py-1.5 text-[13px]">
                <UserRound size={15} className="text-brand-400" />
                <span className="w-16 font-medium">{maskN(p.name)}</span>
                {isTeam && i === 0 && <Badge tone="blue">队长</Badge>}
                <span className="ml-auto text-muted">身份证 {p.idNoMasked}</span>
              </div>
            ))}
          </div>
        )}
        {people.length === 0 && (
          <p className="mt-3 border-t border-line pt-3 text-[13px] text-muted">
            购票人：{buyer.name} · {buyer.phone.slice(0, 3)}****{buyer.phone.slice(-4)}
          </p>
        )}
      </div>

      {tt.needQualification && (
        <div className="flex gap-3 rounded-card bg-white p-4 shadow-card">
          <FileCheck2 className="shrink-0 text-orange-400" />
          <div>
            <p className="font-bold">资质审核提示</p>
            <p className="mt-1 text-[13px] text-gray-600">本票种需要资质审核（{tt.qualificationReq}），需符合组别年龄与参赛要求。审核未通过将全额退款。</p>
          </div>
        </div>
      )}

      <button onClick={() => setCouponOpen(true)} className="flex w-full items-center gap-2 rounded-card bg-white p-4 text-left shadow-card">
        <TicketPercent size={18} className="text-brand-500" />
        <span className="font-semibold">优惠券</span>
        <span className="ml-auto text-[13px] text-muted">{coupon ? <span className="text-brand-500">已选 1 张，优惠 ¥{yuan(discount)}</span> : usable.length ? `${usable.length} 张可用` : "暂无可用"}</span>
        <ChevronRight size={16} className="text-gray-300" />
      </button>

      <div className="rounded-card bg-white p-4 shadow-card">
        {tt.agreementEnabled && (
          <label className="flex items-center gap-2 text-[13px]">
            <input type="checkbox" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} className="h-4 w-4 accent-brand-500" />
            我已阅读并同意
            <Link href={`/events/${event.id}/agreement?view=1`} className="text-brand-500">
              《参赛协议》《报名须知》
            </Link>
          </label>
        )}
        <div className="mt-3 overflow-hidden rounded-xl ring-1 ring-line">
          <p className="bg-gray-50 px-3 py-2 text-[13px] font-semibold">退款规则</p>
          <ul className="space-y-1 px-3 py-2 text-[12px] text-gray-600">
            {tt.refundLines.map((l) => (
              <li key={l}>· {l}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 items-center gap-3 bg-white px-4 pt-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
        <div className="flex-1">
          <p className="text-xs text-muted">应付金额{discount > 0 && <span className="ml-1 text-brand-400">已优惠 ¥{yuan(discount)}</span>}</p>
          <Price cents={pay} size="lg" />
        </div>
        <Button
          size="lg"
          className="w-40"
          loading={pending}
          disabled={(tt.agreementEnabled && !agreed) || (isTeam && !teamName.trim())}
          onClick={async () => {
            const o = await submit();
            if (o) router.replace(`/orders/${o.id}?pay=1`);
          }}
        >
          {tt.agreementEnabled && !agreed ? "请同意协议" : isTeam && !teamName.trim() ? "请填写团队名" : "提交订单"}
        </Button>
      </div>

      <Sheet open={couponOpen} onClose={() => setCouponOpen(false)} title="选择优惠券">
        <div className="space-y-2 pb-4">
          <button onClick={() => (setCouponId(null), setCouponOpen(false))} className={cn("w-full rounded-xl border p-3 text-left text-sm", couponId === null ? "border-brand-400 bg-brand-50" : "border-gray-200")}>
            不使用优惠券
          </button>
          {coupons.map((c) => {
            const ok = c.minSpend <= amount;
            return (
              <button
                key={c.id}
                disabled={!ok}
                onClick={() => (setCouponId(c.id), setCouponOpen(false))}
                className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left", couponId === c.id ? "border-brand-400 bg-brand-50" : "border-gray-200", !ok && "opacity-50")}
              >
                <span className="w-16 text-center text-brand-500">
                  <span className="text-xs">¥</span>
                  <span className="text-2xl font-bold">{yuan(c.amount, 0)}</span>
                </span>
                <span className="flex-1">
                  <span className="block font-semibold">{c.title}</span>
                  <span className="text-xs text-muted">
                    满{yuan(c.minSpend, 0)}可用 · {fmt(c.expireAt, "YYYY.MM.DD")} 到期
                  </span>
                </span>
                {!ok && <span className="text-xs text-muted">未满足</span>}
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}

/* ───────────────────────── 模拟微信支付 ───────────────────────── */

export function PayPanel({ orderId, amount, expireAt, payee, autoOpen, kind }: { orderId: number; amount: number; expireAt: string | null; payee: string; autoOpen?: boolean; kind: "event" | "mall" }) {
  const router = useRouter();
  const [open, setOpen] = useState(!!autoOpen);
  const [paying, setPaying] = useState(false);
  const [cancel, cancelling] = useAction(() => api(`/orders/${orderId}/cancel`, { body: {} }), { success: "订单已取消" });
  const pay = async () => {
    setPaying(true);
    try {
      await api(`/orders/${orderId}/pay`, { body: {} });
      router.replace(`/orders/${orderId}/success`);
    } catch (e) {
      toast(e instanceof Error ? e.message : "支付失败", "error");
      setPaying(false);
    }
  };
  const expire = useMemo(() => (expireAt ? new Date(expireAt).getTime() : 0), [expireAt]);
  return (
    <>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 gap-3 bg-white px-4 pt-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
        <Button variant="outline" size="lg" className="w-32" loading={cancelling} onClick={() => cancel()}>
          取消订单
        </Button>
        <Button size="lg" className="flex-1" onClick={() => setOpen(true)}>
          去支付 ¥{yuan(amount)}
        </Button>
      </div>
      <Sheet open={open} onClose={() => !paying && setOpen(false)} title="微信支付">
        <div className="pb-6 text-center">
          <p className="text-sm text-muted">{payee}</p>
          <p className="mt-2 text-[34px] font-bold tabular-nums">¥{yuan(amount)}</p>
          {expire > 0 && (
            <p className="mt-1 text-xs text-muted">
              剩余支付时间 <Countdown to={expire} className="text-brand-500" onEnd={() => router.refresh()} />
            </p>
          )}
          <div className="mt-5 flex items-center gap-3 rounded-xl bg-gray-50 p-3 text-left">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#07c160] text-lg text-white">✓</span>
            <div className="flex-1">
              <p className="text-[14px] font-semibold">微信支付</p>
              <p className="text-xs text-muted">演示环境 · 模拟支付，不会产生真实扣款</p>
            </div>
            <CheckCircle2 className="text-[#07c160]" />
          </div>
          <Button size="lg" className="mt-6 w-full bg-none bg-[#07c160] shadow-none" loading={paying} onClick={pay}>
            {paying ? "支付中" : "确认支付"}
          </Button>
          <p className="mt-3 flex items-center justify-center gap-1 text-[11px] text-muted">
            <ShieldCheck size={12} /> 平台安全保障 · 你的信息仅用于本次{kind === "event" ? "报名" : "购物"}
          </p>
        </div>
      </Sheet>
    </>
  );
}

export function Spinner() {
  return <Loader2 className="animate-spin" />;
}
