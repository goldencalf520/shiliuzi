/** Mainland China resident ID card (18 digits) helpers. */

const WEIGHTS = [7, 9, 10, 5, 8, 4, 2, 1, 6, 3, 7, 9, 10, 5, 8, 4, 2];
const CHECK_CODES = "10X98765432";

export function normalizeIdNo(v: string): string {
  return v.trim().toUpperCase();
}

export function isValidIdNo(raw: string): boolean {
  const v = normalizeIdNo(raw);
  if (!/^\d{17}[\dX]$/.test(v)) return false;
  const birth = parseBirth(v);
  if (!birth) return false;
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += Number(v[i]) * WEIGHTS[i];
  return CHECK_CODES[sum % 11] === v[17];
}

/** Birth date as "YYYY-MM-DD" (null if malformed) */
export function parseBirth(v: string): string | null {
  const s = v.slice(6, 14);
  const y = Number(s.slice(0, 4));
  const m = Number(s.slice(4, 6));
  const d = Number(s.slice(6, 8));
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return null;
  const date = new Date(Date.UTC(y, m - 1, d));
  if (date.getUTCMonth() !== m - 1) return null;
  return `${s.slice(0, 4)}-${s.slice(4, 6)}-${s.slice(6, 8)}`;
}

/** 17th digit: odd = male, even = female */
export function parseGender(v: string): "male" | "female" {
  return Number(v[16]) % 2 === 1 ? "male" : "female";
}

/** 440106200802030014 → 4401********0014 */
export function maskIdNo(v: string): string {
  const s = normalizeIdNo(v);
  if (s.length < 8) return s;
  return `${s.slice(0, 4)}${"*".repeat(s.length - 8)}${s.slice(-4)}`;
}

/** Full years of age at `at` (defaults to now) given "YYYY-MM-DD" */
export function ageAt(birthDate: string | null | undefined, at: Date = new Date()): number | null {
  if (!birthDate) return null;
  const [y, m, d] = birthDate.split("-").map(Number);
  // Evaluate in CST
  const cst = new Date(at.getTime() + 8 * 3600 * 1000);
  let age = cst.getUTCFullYear() - y;
  const mm = cst.getUTCMonth() + 1;
  const dd = cst.getUTCDate();
  if (mm < m || (mm === m && dd < d)) age -= 1;
  return age;
}

/** Build a valid demo ID number from a 17-digit body (used by seed data) */
export function withCheckDigit(body17: string): string {
  let sum = 0;
  for (let i = 0; i < 17; i++) sum += Number(body17[i]) * WEIGHTS[i];
  return body17 + CHECK_CODES[sum % 11];
}
