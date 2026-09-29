/** Shapes of JSON columns + API DTOs shared by web and (future) mini program. */
import type { Award, RefundType } from "./constants";

export interface EventGroup {
  code: string; // U10
  name: string; // 半场 3×3
  ages: string; // 9-10岁
}

export interface ScheduleItem {
  date: string; // YYYY-MM-DD
  title: string; // 开幕式 / 小组赛
}

export interface VenueZone {
  name: string;
  desc: string;
  image?: string;
}

export interface Sponsor {
  name: string;
  level: string; // 冠名 / 金牌 / 银牌
  intro: string;
  url?: string;
  logo?: string;
  enabled: boolean;
}

export interface AgreementSection {
  title: string;
  items: string[];
}

export interface Agreement {
  title: string;
  updatedAt?: string;
  sections: AgreementSection[];
}

export interface ExtraField {
  name: string;
  required: boolean;
}

export interface RefundRule {
  type: RefundType;
  ratio: number; // 0-100
  hours?: number; // for before_start
}

export interface ProductSpecs {
  sizes: string[];
  colors: string[];
}

export interface AddressInfo {
  name: string;
  phone: string;
  region: string;
  detail: string;
}

export interface OrgLicense {
  name: string; // 营业执照
  image?: string;
}

export interface BankInfo {
  method: string; // 对公账户
  bank: string;
  account: string;
}

export interface CertificateInfo {
  award: Award;
}

/** Unified API envelope */
export interface ApiResult<T = unknown> {
  code: number; // 0 = ok
  message?: string;
  data?: T;
}
