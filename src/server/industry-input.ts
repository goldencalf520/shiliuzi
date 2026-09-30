import "server-only";
import { z } from "zod";
import { COMPANY_TAGS, INDUSTRY_NAMES } from "@/shared/industry";

const str = (max: number) => z.string().trim().max(max);
const optStr = (max: number) => z.string().trim().max(max).nullish().transform((v) => v || null);
const list = (max: number) => z.array(z.string().trim().min(1).max(20)).max(max);
const stage = z.object({ title: str(10), desc: str(40) });

export const companyInput = z.object({
  name: str(60).min(2, "请填写企业名称"),
  logoText: str(16).min(1, "请填写 Logo 文字"),
  logoColor: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Logo 颜色格式应为 #RRGGBB"),
  logo: optStr(2000),
  provinceId: z.number().int().positive(),
  cityId: z.number().int().positive().nullish(),
  district: optStr(30),
  industry: z.string().refine((v) => INDUSTRY_NAMES.includes(v), "行业类型不在可选范围"),
  products: list(6),
  tags: z.array(z.enum(COMPANY_TAGS)).max(4),
  foundedYear: z.number().int().min(1800).max(2100).nullish(),
  employees: z.number().int().min(0).max(10_000_000),
  plantArea: optStr(20),
  capacity: optStr(20),
  intro: str(1000),
  certificates: z.array(z.object({ name: str(20).min(1), kind: z.enum(["license", "hightech", "iso", "patent", "other"]) })).max(12),
  contactName: optStr(20),
  contactPhone: z
    .string()
    .trim()
    .regex(/^(1\d{10}|0\d{2,3}-?\d{7,8}|400-?\d{3}-?\d{4})?$/, "联系电话格式不正确")
    .nullish(),
  website: z
    .string()
    .trim()
    .max(200)
    .regex(/^(https?:\/\/.+)?$/, "官网需以 http:// 或 https:// 开头")
    .nullish()
    .transform((v) => v || null),
  recommended: z.boolean(),
  provinceLeader: z.boolean(),
  status: z.enum(["listed", "hidden"]),
  sort: z.number().int().min(0).max(100000),
});

export const provinceInput = z.object({
  slogan: str(40),
  leadIndustry: str(20).min(1),
  industries: list(8).min(1, "至少填写 1 个优势产业"),
  parkCount: z.number().int().min(0),
  companyStat: z.number().int().min(0),
  govUrl: z
    .string()
    .trim()
    .max(200)
    .regex(/^(https?:\/\/.+)?$/, "政务官网需以 http:// 或 https:// 开头")
    .nullish()
    .transform((v) => v || null),
  hot: z.boolean(),
  hue: z.number().int().min(0).max(359),
  sort: z.number().int().min(0).max(100000),
});

export const cityInput = z.object({
  provinceId: z.number().int().positive(),
  name: str(20).min(1, "请填写名称"),
  industries: list(6),
  leadIndustry: str(20).min(1, "请填写主导产业"),
  featureIndustry: str(40),
  chainPosition: str(40),
  scale: str(20),
  parkCount: z.number().int().min(0),
  keyProducts: str(60),
  chain: z.object({ up: stage, mid: stage, down: stage }).nullable(),
  coreStat: z.number().int().min(0),
  hue: z.number().int().min(0).max(359),
  sort: z.number().int().min(0).max(100000),
});
