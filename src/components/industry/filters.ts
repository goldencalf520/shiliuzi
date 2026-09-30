/** 企业筛选项（城市页 / 搜索页共用） */
import { COMPANY_AGES, COMPANY_SCALES, COMPANY_TAGS, INDUSTRY_NAMES } from "@/shared/industry";
import type { FilterItem } from "./client";

const opts = (list: readonly string[]) => list.map((v) => ({ value: v, label: v }));

export const industryFilter = (label = "行业类型"): FilterItem => ({ label, groups: [{ key: "industry", options: opts(INDUSTRY_NAMES) }] });
export const tagFilter = (label = "认证类型"): FilterItem => ({ label, groups: [{ key: "tag", options: opts(COMPANY_TAGS) }] });
export const scaleFilter: FilterItem = { label: "企业规模", groups: [{ key: "scale", options: COMPANY_SCALES.map((s) => ({ value: s.value, label: s.label })) }] };
export const ageGroup = { key: "age", title: "成立年限", options: COMPANY_AGES.map((a) => ({ value: a.value, label: a.label })) };
export const scaleGroup = { key: "scale", title: "企业规模", options: COMPANY_SCALES.map((s) => ({ value: s.value, label: s.label })) };
