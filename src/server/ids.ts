import { createHash, randomInt } from "node:crypto";
import { fmt } from "@/shared/format";

const digits = (n: number) => Array.from({ length: n }, () => randomInt(0, 10)).join("");

/** 订单号: SGZ + yyyyMMdd + 6 random digits */
export function newOrderNo(prefix = "SGZ", at = new Date()): string {
  return `${prefix}${fmt(at, "YYYYMMDD")}${digits(6)}`;
}

/** 电子票码: ET + 16 digits */
export function newTicketCode(): string {
  return `ET${digits(16)}`;
}

/** 证书编号 */
export function newCertNo(at = new Date()): string {
  return `SLZ${fmt(at, "YYYYMMDD")}${digits(4)}`;
}

export function hashIdNo(idNo: string): string {
  return createHash("sha256").update(`slz-id:${idNo.trim().toUpperCase()}`).digest("hex");
}
