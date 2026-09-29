/**
 * Formatting helpers. All wall-clock times are shown in China Standard Time (UTC+8, no DST),
 * regardless of where the code runs (Vercel functions run in UTC).
 */

const CST_OFFSET_MS = 8 * 3600 * 1000;
const WEEKDAYS = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

type DateLike = Date | string | number | null | undefined;

function toDate(d: DateLike): Date | null {
  if (d === null || d === undefined || d === "") return null;
  const date = d instanceof Date ? d : new Date(d);
  return Number.isNaN(date.getTime()) ? null : date;
}

function cstParts(d: Date) {
  const s = new Date(d.getTime() + CST_OFFSET_MS);
  return {
    y: s.getUTCFullYear(),
    M: s.getUTCMonth() + 1,
    d: s.getUTCDate(),
    h: s.getUTCHours(),
    m: s.getUTCMinutes(),
    s: s.getUTCSeconds(),
    w: s.getUTCDay(),
  };
}

const p2 = (n: number) => String(n).padStart(2, "0");

/**
 * Format a date. Tokens: YYYY MM DD HH mm ss W(周x)
 * e.g. fmt(d, "YYYY.MM.DD HH:mm")
 */
export function fmt(d: DateLike, pattern = "YYYY-MM-DD HH:mm"): string {
  const date = toDate(d);
  if (!date) return "";
  const t = cstParts(date);
  return pattern
    .replace("YYYY", String(t.y))
    .replace("MM", p2(t.M))
    .replace("DD", p2(t.d))
    .replace("HH", p2(t.h))
    .replace("mm", p2(t.m))
    .replace("ss", p2(t.s))
    .replace("W", WEEKDAYS[t.w]);
}

/** "2026-05-01T09:00" (from <input type=datetime-local>) interpreted as CST → Date */
export function parseCstInput(v: string): Date | null {
  if (!v) return null;
  const withSec = v.length === 16 ? `${v}:00` : v;
  const d = new Date(`${withSec}+08:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** Date → "2026-05-01T09:00" for <input type=datetime-local> (CST) */
export function toCstInput(d: DateLike): string {
  const date = toDate(d);
  return date ? fmt(date, "YYYY-MM-DDTHH:mm") : "";
}

/** Date range like "2026.05.01-05.05" */
export function fmtRange(a: DateLike, b: DateLike): string {
  const da = toDate(a);
  const db = toDate(b);
  if (!da) return "";
  if (!db) return fmt(da, "YYYY.MM.DD");
  const pa = cstParts(da);
  const pb = cstParts(db);
  if (pa.y === pb.y && pa.M === pb.M && pa.d === pb.d) return `${fmt(da, "YYYY.MM.DD HH:mm")}-${fmt(db, "HH:mm")}`;
  if (pa.y === pb.y) return `${fmt(da, "YYYY.MM.DD")}-${fmt(db, "MM.DD")}`;
  return `${fmt(da, "YYYY.MM.DD")}-${fmt(db, "YYYY.MM.DD")}`;
}

/** Days between two dates, inclusive by calendar day (CST) */
export function dayCount(a: DateLike, b: DateLike): number {
  const da = toDate(a);
  const db = toDate(b);
  if (!da || !db) return 0;
  const day = (x: Date) => Math.floor((x.getTime() + CST_OFFSET_MS) / 86400000);
  return day(db) - day(da) + 1;
}

/** "3分钟前" style relative time */
export function fromNow(d: DateLike, now = Date.now()): string {
  const date = toDate(d);
  if (!date) return "";
  const diff = Math.floor((now - date.getTime()) / 1000);
  if (diff < 60) return "刚刚";
  if (diff < 3600) return `${Math.floor(diff / 60)}分钟前`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}小时前`;
  if (diff < 86400 * 2) return `昨天 ${fmt(date, "HH:mm")}`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}天前`;
  return fmt(date, "MM-DD HH:mm");
}

/** cents → "199.00" */
export function yuan(cents: number | null | undefined, digits = 2): string {
  const v = (cents ?? 0) / 100;
  return v.toFixed(digits);
}

/** cents → "199" or "199.5" (trim trailing zeros) */
export function yuanShort(cents: number | null | undefined): string {
  const v = (cents ?? 0) / 100;
  return Number.isInteger(v) ? String(v) : String(Number(v.toFixed(2)));
}

/** yuan string/number → cents (rounded) */
export function toCents(v: string | number): number {
  const n = typeof v === "number" ? v : Number.parseFloat(v);
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

/** 12680 → "1.3万"; small numbers unchanged */
export function compactNum(n: number): string {
  if (n >= 10000) return `${(n / 10000).toFixed(n >= 100000 ? 0 : 1)}万`;
  return String(n);
}

export function maskPhone(phone: string | null | undefined): string {
  if (!phone) return "";
  return phone.length >= 11 ? `${phone.slice(0, 3)}****${phone.slice(-4)}` : phone;
}

/** 张小明 → 张*明, 李刚 → 李*, 欧阳娜娜 → 欧**娜 */
export function maskName(name: string | null | undefined): string {
  if (!name) return "";
  const chars = [...name];
  if (chars.length <= 1) return name;
  if (chars.length === 2) return `${chars[0]}*`;
  return chars[0] + "*".repeat(chars.length - 2) + chars[chars.length - 1];
}
