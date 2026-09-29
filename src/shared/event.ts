/** Pure event/ticket business rules (shared with the mini program). */
import type { EventPhase, EventStatus, GenderLimit } from "./constants";
import type { RefundRule } from "./types";
import { ageAt } from "./idcard";

interface PhaseEvent {
  status: string;
  mode: string;
  startAt: Date | string | null;
  endAt: Date | string | null;
  regStartAt: Date | string | null;
  regEndAt: Date | string | null;
}
interface PhaseTicket {
  stock: number;
  enabled?: boolean;
}

const t = (d: Date | string | null | undefined) => (d ? new Date(d).getTime() : NaN);

/** Derive the user-facing phase of an event from its status, times and stock. */
export function eventPhase(ev: PhaseEvent, types: PhaseTicket[] = [], now = Date.now()): EventPhase {
  if (ev.status !== "published") return ev.status as Exclude<EventStatus, "published">;
  const end = t(ev.endAt);
  const start = t(ev.startAt);
  const regStart = t(ev.regStartAt);
  const regEnd = t(ev.regEndAt);
  if (end && now > end) return "ended";
  if (start && now >= start) return "ongoing";
  if (regStart && now < regStart) return "upcoming";
  const active = types.filter((x) => x.enabled !== false);
  if (active.length > 0 && active.every((x) => x.stock <= 0)) return "soldout";
  if (regEnd && now > regEnd) return "waiting";
  return ev.mode === "watch" ? "selling" : "registering";
}

/** Can the user buy/register right now? */
export function isPurchasable(phase: EventPhase): boolean {
  return phase === "registering" || phase === "selling";
}

export const PHASE_TONE: Record<EventPhase, "brand" | "orange" | "gray" | "green" | "blue" | "purple"> = {
  upcoming: "purple",
  registering: "brand",
  selling: "brand",
  soldout: "gray",
  waiting: "orange",
  ongoing: "green",
  ended: "gray",
  draft: "gray",
  pending: "orange",
  rejected: "brand",
  offline: "gray",
};

/* ───────── Completeness check (赛事编辑 · 完整性检查) ───────── */

export interface CompletenessInput {
  title: string | null;
  cover: string | null;
  city: string | null;
  address: string | null;
  startAt: Date | string | null;
  endAt: Date | string | null;
  regStartAt: Date | string | null;
  regEndAt: Date | string | null;
  notices: string[];
  intro: string | null;
  disclaimer: string | null;
  gallery: string[];
  tags: string[];
}

export interface CompletenessItem {
  key: "basic" | "detail" | "tickets" | "tags";
  label: string;
  done: boolean;
  missing: string[];
}

export function checkCompleteness(ev: CompletenessInput, ticketCount: number): CompletenessItem[] {
  const basicMissing: string[] = [];
  if (!ev.title) basicMissing.push("赛事名称");
  if (!ev.cover) basicMissing.push("赛事封面");
  if (!ev.city) basicMissing.push("地区");
  if (!ev.address) basicMissing.push("详细地址");
  if (!ev.startAt || !ev.endAt) basicMissing.push("赛事时间");
  if (!ev.regStartAt || !ev.regEndAt) basicMissing.push("报名时间");
  const timeErr = validateTimes(ev);
  if (timeErr) basicMissing.push(timeErr);

  const detailMissing: string[] = [];
  if (!ev.notices?.length) detailMissing.push("须知");
  if (!ev.intro) detailMissing.push("简介");
  if (!ev.disclaimer) detailMissing.push("免责");
  if (!ev.gallery?.length) detailMissing.push("图集");

  return [
    { key: "basic", label: "基础信息", done: basicMissing.length === 0, missing: basicMissing },
    {
      key: "detail",
      label: "图文详情",
      done: detailMissing.length === 0,
      missing: detailMissing.length ? [`未配置${detailMissing.join("、")}`] : [],
    },
    { key: "tickets", label: "票种库存", done: ticketCount > 0, missing: ticketCount > 0 ? [] : ["未配置票种"] },
    { key: "tags", label: "赛事标签", done: (ev.tags?.length ?? 0) > 0, missing: ev.tags?.length ? [] : ["未选择赛事标签"] },
  ];
}

/** Returns an error message if the time settings are inconsistent */
export function validateTimes(ev: {
  startAt: Date | string | null;
  endAt: Date | string | null;
  regStartAt: Date | string | null;
  regEndAt: Date | string | null;
}): string | null {
  const [s, e, rs, re] = [t(ev.startAt), t(ev.endAt), t(ev.regStartAt), t(ev.regEndAt)];
  if (s && e && e <= s) return "赛事结束时间必须晚于开始时间";
  if (rs && re && re <= rs) return "报名结束时间必须晚于报名开始时间";
  if (re && s && re > s) return "报名结束时间不能晚于赛事开始时间";
  return null;
}

/* ───────── Eligibility ───────── */

export interface EligibilityRule {
  minAge: number | null;
  maxAge: number | null;
  gender: string;
}

export function checkEligibility(
  rule: EligibilityRule,
  person: { birthDate: string; gender: string; name?: string },
  at: Date,
): string | null {
  const age = ageAt(person.birthDate, at);
  const who = person.name ? `${person.name}` : "报名人";
  if (age !== null) {
    if (rule.minAge != null && age < rule.minAge) return `${who}年龄 ${age} 岁，低于组别最小年龄 ${rule.minAge} 岁`;
    if (rule.maxAge != null && age > rule.maxAge) return `${who}年龄 ${age} 岁，超过组别最大年龄 ${rule.maxAge} 岁`;
  }
  const g = rule.gender as GenderLimit;
  if (g !== "any" && person.gender !== g) return `${who}性别不符合组别要求`;
  return null;
}

/* ───────── Refunds ───────── */

export interface RefundQuote {
  allowed: boolean;
  ratio: number;
  amount: number;
  reason: string;
}

export function quoteRefund(
  rule: RefundRule,
  payAmount: number,
  ev: { regEndAt: Date | string | null; startAt: Date | string | null },
  now = Date.now(),
): RefundQuote {
  if (rule.type === "none") return { allowed: false, ratio: 0, amount: 0, reason: "该票种不支持退款" };
  if (rule.type === "before_deadline") {
    if (t(ev.regEndAt) && now > t(ev.regEndAt)) return { allowed: false, ratio: 0, amount: 0, reason: "报名已截止，不支持退款" };
  }
  if (rule.type === "before_start") {
    const hours = rule.hours ?? 24;
    if (t(ev.startAt) && now > t(ev.startAt) - hours * 3600000)
      return { allowed: false, ratio: 0, amount: 0, reason: `需在开赛前 ${hours} 小时申请退款` };
  }
  const ratio = Math.max(0, Math.min(100, rule.ratio));
  return { allowed: true, ratio, amount: Math.floor((payAmount * ratio) / 100), reason: `可退 ${ratio}%` };
}

export function describeRefund(rule: RefundRule): string[] {
  if (rule.type === "none") return ["该票种售出后不支持退款"];
  if (rule.type === "before_deadline")
    return [`报名截止前申请退款，按 ${rule.ratio}% 退还报名费`, "报名截止后不支持退款", "退款将在审核通过后的 1-3 个工作日内原路退回"];
  return [
    `开赛前 ${rule.hours ?? 24} 小时以上申请，退还 ${rule.ratio}%`,
    `开赛前 ${rule.hours ?? 24} 小时内不予退款`,
    "退款将在审核通过后 1-7 个工作日内原路退回",
  ];
}
