/** 全国产业资源对接平台：共享常量（网站 / 小程序 / 服务端共用） */

/** 行业类型（筛选口径，同时用于「热门产业」） */
export const INDUSTRIES = [
  { name: "电子信息", icon: "cpu", desc: "芯片、通信设备、智能终端、软件与信息服务" },
  { name: "智能制造", icon: "factory", desc: "工业机器人、数控机床、智能装备与工业软件" },
  { name: "新能源", icon: "zap", desc: "动力电池、光伏、风电、储能与氢能" },
  { name: "汽车制造", icon: "car", desc: "整车、新能源汽车、汽车零部件与智能网联" },
  { name: "生物医药", icon: "pill", desc: "创新药、医疗器械、生物制品与中医药" },
  { name: "新材料", icon: "layers", desc: "先进金属、化工新材料、复合材料与稀土功能材料" },
  { name: "装备制造", icon: "cog", desc: "工程机械、轨道交通、航空航天与海工装备" },
  { name: "互联网", icon: "globe", desc: "平台经济、云计算、人工智能与数字内容" },
  { name: "石油化工", icon: "flask", desc: "炼化一体化、精细化工与化工新材料" },
  { name: "有色金属", icon: "gem", desc: "铜铝铅锌、稀有金属冶炼与深加工" },
  { name: "现代农业", icon: "wheat", desc: "粮油加工、特色农产品、种业与农机" },
  { name: "消费品", icon: "bag", desc: "食品饮料、家电、纺织服装与日用消费品" },
] as const;
export type IndustryName = (typeof INDUSTRIES)[number]["name"];
export const INDUSTRY_NAMES = INDUSTRIES.map((i) => i.name) as string[];

/** 企业资质标签（企业类型 / 认证类型） */
export const COMPANY_TAGS = ["高新企业", "龙头企业", "专精特新", "规模以上"] as const;
export type CompanyTag = (typeof COMPANY_TAGS)[number];
export const TAG_TONE: Record<string, "green" | "blue" | "orange" | "purple"> = {
  高新企业: "green",
  龙头企业: "orange",
  专精特新: "blue",
  规模以上: "purple",
};

/** 企业规模（按员工人数） */
export const COMPANY_SCALES = [
  { value: "giant", label: "特大型（1万人以上）", min: 10000, max: Infinity },
  { value: "large", label: "大型（1000-1万人）", min: 1000, max: 9999 },
  { value: "medium", label: "中型（300-999人）", min: 300, max: 999 },
  { value: "small", label: "小微（300人以下）", min: 0, max: 299 },
] as const;
export type CompanyScale = (typeof COMPANY_SCALES)[number]["value"];

/** 成立年限 */
export const COMPANY_AGES = [
  { value: "lt5", label: "5 年以内", min: 0, max: 4 },
  { value: "5to10", label: "5-10 年", min: 5, max: 10 },
  { value: "10to20", label: "10-20 年", min: 11, max: 20 },
  { value: "gt20", label: "20 年以上", min: 21, max: Infinity },
] as const;
export type CompanyAge = (typeof COMPANY_AGES)[number]["value"];

export const DEMAND_KINDS = {
  buy: "采购需求",
  supply: "供应资源",
  correction: "数据纠错",
} as const;
export type DemandKind = keyof typeof DEMAND_KINDS;

export const DEMAND_STATUS = {
  pending: "待处理",
  contacted: "已对接",
  closed: "已关闭",
} as const;
export type DemandStatus = keyof typeof DEMAND_STATUS;

export const DEMAND_DESC_MAX = 100;

/** 企业列表每页条数 */
export const PAGE_SIZE = 20;

/** 20万+ / 5000+ / 800 */
export function fmtEmployees(n: number): string {
  if (n >= 10000) return `${Math.floor(n / 10000)}万+`;
  if (n >= 1000) return `${Math.floor(n / 1000) * 1000}+`;
  return String(n);
}

/** 32000 → 3.2万+ ； 321 → 321 */
export function fmtStat(n: number): string {
  if (n >= 10000) return `${(Math.floor(n / 1000) / 10).toString()}万+`;
  if (n >= 1000) return `${Math.floor(n / 100) * 100}+`;
  return String(n);
}


/** 平台联系方式（上线前替换为真实信息；icp 为空时不展示） */
export const PLATFORM_CONTACT = {
  hotline: "400-888-1234",
  hours: "工作日 9:00-18:00",
  wechat: "扫码添加客服",
  email: "service@industrylink.com",
  icp: "",
  version: "V1.0.0",
};

/** 每个用户每 24 小时的上限（防刷 / 防爬取联系方式） */
export const DAILY_LIMITS = { phoneViews: 30, demands: 10 };

/** 票务平台（原石榴籽赛事票务）的页面前缀，其余页面属于产业对接平台 */
const TICKETING_PREFIXES = [
  "/ticketing",
  "/events",
  "/community",
  "/mall",
  "/me",
  "/tickets",
  "/orders",
  "/cart",
  "/checkout",
  "/messages",
  "/join",
  "/certificates",
  "/merchant",
  "/organizer",
];

export function isTicketingPath(path: string): boolean {
  const p = path.split("?")[0];
  return TICKETING_PREFIXES.some((x) => p === x || p.startsWith(`${x}/`));
}
