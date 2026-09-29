/**
 * Domain enums + display labels.
 * Pure TypeScript — no React / Next / DB imports, so the WeChat mini program can reuse this file as-is.
 */

export const SPORTS = {
  basketball: "篮球",
  football: "足球",
  running: "路跑",
  badminton: "羽毛球",
  swimming: "游泳",
  family: "亲子",
  market: "市集活动",
  general: "综合",
} as const;
export type Sport = keyof typeof SPORTS;

/** 赛事类型：观赛 / 参赛 / 综合 */
export const EVENT_MODES = { watch: "观赛", compete: "参赛", mixed: "综合" } as const;
export type EventMode = keyof typeof EVENT_MODES;

/** 实名认证要求 */
export const REALNAME_MODES = { none: "不需要", phone: "手机号", idcard: "姓名身份证", face: "人脸核验" } as const;
export type RealnameMode = keyof typeof REALNAME_MODES;

/** 审核/上架状态（由赛事方与平台控制） */
export const EVENT_STATUS = {
  draft: "草稿",
  pending: "待审核",
  rejected: "已驳回",
  published: "已上架",
  offline: "已下架",
} as const;
export type EventStatus = keyof typeof EVENT_STATUS;

/** 面向用户的赛事阶段（根据时间与库存推导） */
export const EVENT_PHASES = {
  upcoming: "即将开售",
  registering: "报名中",
  selling: "售票中",
  soldout: "已售罄",
  waiting: "即将开赛",
  ongoing: "进行中",
  ended: "已结束",
  draft: "草稿",
  pending: "待审核",
  rejected: "已驳回",
  offline: "已下架",
} as const;
export type EventPhase = keyof typeof EVENT_PHASES;

export const TICKET_KINDS = { athlete: "运动员报名", audience: "观众票", family: "亲子票", vip: "VIP票" } as const;
export type TicketKind = keyof typeof TICKET_KINDS;

export const TICKET_MODES = { individual: "个人", team: "团队" } as const;
export type TicketMode = keyof typeof TICKET_MODES;

export const GENDER_LIMITS = { any: "不限", male: "男", female: "女" } as const;
export type GenderLimit = keyof typeof GENDER_LIMITS;

export const RELATIONS = { self: "本人", family: "家人", friend: "朋友" } as const;
export type Relation = keyof typeof RELATIONS;

export const PARTICIPANT_VERIFY = {
  verified: "已核验",
  verifying: "核验中",
  failed: "失败",
  unverified: "未核验",
} as const;
export type ParticipantVerify = keyof typeof PARTICIPANT_VERIFY;

export const ORDER_KINDS = { event: "赛事订单", mall: "商城订单" } as const;
export type OrderKind = keyof typeof ORDER_KINDS;

export const ORDER_STATUS = {
  pending: "待支付",
  paid: "已支付",
  shipped: "已发货",
  completed: "已完成",
  cancelled: "已取消",
  refunding: "退款中",
  refunded: "已退款",
} as const;
export type OrderStatus = keyof typeof ORDER_STATUS;

/** 报名资质审核状态 */
export const AUDIT_STATUS = { none: "无需审核", pending: "待审核", approved: "已通过", rejected: "已驳回" } as const;
export type AuditStatus = keyof typeof AUDIT_STATUS;

export const TICKET_STATUS = { unused: "待核销", used: "已核销", expired: "已过期", refunded: "已退款" } as const;
export type TicketStatus = keyof typeof TICKET_STATUS;

export const VERIFY_FAIL_REASONS = { used: "已使用", expired: "已过期", invalid: "无效码", forbidden: "无权核销" } as const;
export type VerifyFailReason = keyof typeof VERIFY_FAIL_REASONS;

export const ORG_TYPES = { merchant: "商家", organizer: "赛事方" } as const;
export type OrgType = keyof typeof ORG_TYPES;

export const ORG_STATUS = { pending: "审核中", approved: "已入驻", rejected: "已驳回", disabled: "已停用" } as const;
export type OrgStatus = keyof typeof ORG_STATUS;

export const MERCHANT_KINDS = { individual: "个体工商户", company: "企业", brand: "品牌合作伙伴" } as const;
export type MerchantKind = keyof typeof MERCHANT_KINDS;

export const PRODUCT_CATEGORIES = {
  ethnic: "民族好物",
  farm: "助农产品",
  culture: "运动文创",
  toys: "篮球潮玩",
  jersey: "定制球衣",
  food: "市集美食",
} as const;
export type ProductCategory = keyof typeof PRODUCT_CATEGORIES;

export const DELIVERY = { express: "快递", pickup: "自提" } as const;
export type Delivery = keyof typeof DELIVERY;

export const MESSAGE_CATEGORIES = {
  event: "赛事通知",
  order: "订单通知",
  community: "社区互动",
  system: "系统通知",
  service: "客服",
} as const;
export type MessageCategory = keyof typeof MESSAGE_CATEGORIES;

export const POST_KINDS = { post: "动态", buddy: "找搭子" } as const;
export type PostKind = keyof typeof POST_KINDS;

export const AWARDS = { champion: "冠军", runnerup: "亚军", third: "季军", excellent: "优秀奖", finisher: "完赛" } as const;
export type Award = keyof typeof AWARDS;

export const REFUND_TYPES = {
  before_deadline: "报名截止前",
  before_start: "开赛前",
  none: "不退款",
} as const;
export type RefundType = keyof typeof REFUND_TYPES;

export const SETTLE_TRIGGERS = { deadline: "报名截止后", verify: "核销触发" } as const;
export type SettleTrigger = keyof typeof SETTLE_TRIGGERS;

export const EVENT_TAG_PRESETS = [
  "青少年篮球",
  "3×3",
  "社区赛事",
  "民族团结",
  "街 BA",
  "亲子观赛",
  "城市运动",
  "暑期营",
  "市集联动",
  "热门推荐",
  "限时优惠",
  "官方认证",
];

export const CITIES = ["广州市", "深圳市", "佛山市", "北京市", "上海市", "乌鲁木齐市"];

export const PROVINCES: Record<string, string[]> = {
  广东省: ["广州市", "深圳市", "佛山市", "东莞市", "珠海市"],
  北京市: ["北京市"],
  上海市: ["上海市"],
  新疆维吾尔自治区: ["乌鲁木齐市", "喀什地区", "伊犁哈萨克自治州"],
};

/** 订单支付超时（分钟） */
export const PAY_TIMEOUT_MINUTES = 15;
/** 100 积分 = 1 元 */
export const POINTS_PER_YUAN = 100;
/** 电子票动态二维码有效期（秒） */
export const QR_TTL_SECONDS = 300;
