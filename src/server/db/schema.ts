import {
  pgTable,
  serial,
  integer,
  text,
  boolean,
  timestamp,
  jsonb,
  primaryKey,
  index,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  AddressInfo,
  Agreement,
  BankInfo,
  EventGroup,
  ExtraField,
  OrgLicense,
  ProductSpecs,
  RefundRule,
  ScheduleItem,
  Sponsor,
  VenueZone,
} from "@/shared/types";

const ts = (name: string) => timestamp(name, { withTimezone: true, mode: "date" });
const createdAt = () => ts("created_at").notNull().defaultNow();

/* ───────────────────────── Users & identity ───────────────────────── */

export const users = pgTable(
  "users",
  {
    id: serial("id").primaryKey(),
    phone: text("phone").notNull(),
    nickname: text("nickname").notNull(),
    avatar: text("avatar"),
    /** user | admin */
    role: text("role").notNull().default("user"),
    city: text("city").default("广州市"),
    bio: text("bio"),
    level: integer("level").notNull().default(1),
    points: integer("points").notNull().default(0),
    realName: text("real_name"),
    idNoMasked: text("id_no_masked"),
    idNoHash: text("id_no_hash"),
    faceVerified: boolean("face_verified").notNull().default(false),
    realNameAt: ts("real_name_at"),
    wxOpenid: text("wx_openid"),
    bannedAt: ts("banned_at"),
    createdAt: createdAt(),
  },
  (t) => [uniqueIndex("users_phone_idx").on(t.phone), uniqueIndex("users_wx_openid_idx").on(t.wxOpenid)],
);

/** 报名人（本人 / 家人 / 朋友） */
export const participants = pgTable(
  "participants",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    name: text("name").notNull(),
    idNoMasked: text("id_no_masked").notNull(),
    idNoHash: text("id_no_hash").notNull(),
    birthDate: text("birth_date").notNull(),
    gender: text("gender").notNull(),
    phone: text("phone").notNull(),
    relation: text("relation").notNull().default("family"),
    isDefault: boolean("is_default").notNull().default(false),
    verifyStatus: text("verify_status").notNull().default("verified"),
    createdAt: createdAt(),
  },
  (t) => [index("participants_user_idx").on(t.userId)],
);

export const addresses = pgTable("addresses", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  name: text("name").notNull(),
  phone: text("phone").notNull(),
  region: text("region").notNull(),
  detail: text("detail").notNull(),
  isDefault: boolean("is_default").notNull().default(false),
  createdAt: createdAt(),
});

/* ───────────────────────── Organizations (商家 / 赛事方) ───────────────────────── */

export const organizations = pgTable(
  "organizations",
  {
    id: serial("id").primaryKey(),
    ownerId: integer("owner_id").notNull(),
    /** merchant | organizer */
    type: text("type").notNull(),
    /** individual | company | brand */
    kind: text("kind").notNull().default("company"),
    name: text("name").notNull(),
    logo: text("logo"),
    category: text("category"),
    address: text("address"),
    contactName: text("contact_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    licenses: jsonb("licenses").$type<OrgLicense[]>().notNull().default([]),
    bank: jsonb("bank").$type<BankInfo | null>(),
    partnerCode: text("partner_code"),
    verified: boolean("verified").notNull().default(false),
    /** pending | approved | rejected | disabled */
    status: text("status").notNull().default("pending"),
    rejectReason: text("reject_reason"),
    reviewedAt: ts("reviewed_at"),
    createdAt: createdAt(),
  },
  (t) => [index("orgs_owner_idx").on(t.ownerId)],
);

/* ───────────────────────── Events ───────────────────────── */

export const events = pgTable(
  "events",
  {
    id: serial("id").primaryKey(),
    orgId: integer("org_id").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    cover: text("cover"),
    sport: text("sport").notNull().default("basketball"),
    mode: text("mode").notNull().default("compete"),
    realnameMode: text("realname_mode").notNull().default("idcard"),
    province: text("province"),
    city: text("city"),
    district: text("district"),
    venue: text("venue"),
    address: text("address"),
    lat: text("lat"),
    lng: text("lng"),
    startAt: ts("start_at"),
    endAt: ts("end_at"),
    regStartAt: ts("reg_start_at"),
    regEndAt: ts("reg_end_at"),
    /** draft | pending | rejected | published | offline */
    status: text("status").notNull().default("draft"),
    rejectReason: text("reject_reason"),
    notices: jsonb("notices").$type<string[]>().notNull().default([]),
    intro: text("intro"),
    gallery: jsonb("gallery").$type<string[]>().notNull().default([]),
    disclaimer: text("disclaimer"),
    forceReadSeconds: integer("force_read_seconds").notNull().default(10),
    sponsors: jsonb("sponsors").$type<Sponsor[]>().notNull().default([]),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    groups: jsonb("groups").$type<EventGroup[]>().notNull().default([]),
    schedule: jsonb("schedule").$type<ScheduleItem[]>().notNull().default([]),
    zones: jsonb("zones").$type<VenueZone[]>().notNull().default([]),
    agreement: jsonb("agreement").$type<Agreement | null>(),
    featured: boolean("featured").notNull().default(false),
    views: integer("views").notNull().default(0),
    submittedAt: ts("submitted_at"),
    publishedAt: ts("published_at"),
    createdAt: createdAt(),
    updatedAt: ts("updated_at").notNull().defaultNow(),
  },
  (t) => [index("events_org_idx").on(t.orgId), index("events_status_idx").on(t.status)],
);

/** 组别 / 票种 */
export const ticketTypes = pgTable(
  "ticket_types",
  {
    id: serial("id").primaryKey(),
    eventId: integer("event_id").notNull(),
    name: text("name").notNull(),
    /** athlete | audience | family | vip */
    kind: text("kind").notNull().default("athlete"),
    /** individual | team */
    mode: text("mode").notNull().default("individual"),
    desc: text("desc"),
    price: integer("price").notNull(),
    quota: integer("quota").notNull(), // 名额上限 (0 = 不限)
    stock: integer("stock").notNull(), // 剩余库存
    sold: integer("sold").notNull().default(0),
    teamMin: integer("team_min").notNull().default(1),
    teamMax: integer("team_max").notNull().default(1),
    needQualification: boolean("need_qualification").notNull().default(false),
    qualificationReq: text("qualification_req"),
    agreementEnabled: boolean("agreement_enabled").notNull().default(true),
    minAge: integer("min_age"),
    maxAge: integer("max_age"),
    gender: text("gender").notNull().default("any"),
    extraFields: jsonb("extra_fields").$type<ExtraField[]>().notNull().default([]),
    refundRule: jsonb("refund_rule").$type<RefundRule>().notNull().default({ type: "before_deadline", ratio: 80 }),
    settleTrigger: text("settle_trigger").notNull().default("deadline"),
    settleDays: integer("settle_days").notNull().default(7),
    saleStartAt: ts("sale_start_at"),
    saleEndAt: ts("sale_end_at"),
    sort: integer("sort").notNull().default(10),
    enabled: boolean("enabled").notNull().default(true),
    createdAt: createdAt(),
  },
  (t) => [index("ticket_types_event_idx").on(t.eventId)],
);

/** 赛事带货商品 */
export const eventProducts = pgTable("event_products", {
  id: serial("id").primaryKey(),
  eventId: integer("event_id").notNull(),
  productId: integer("product_id"),
  spuId: text("spu_id").notNull(),
  skuId: text("sku_id").notNull().default("0"),
  commissionRate: integer("commission_rate").notNull().default(10),
  sort: integer("sort").notNull().default(10),
  ruleSnapshot: text("rule_snapshot"),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: createdAt(),
});

export const eventFavorites = pgTable(
  "event_favorites",
  {
    userId: integer("user_id").notNull(),
    eventId: integer("event_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.eventId] })],
);

/* ───────────────────────── Mall ───────────────────────── */

export const products = pgTable(
  "products",
  {
    id: serial("id").primaryKey(),
    orgId: integer("org_id").notNull(),
    title: text("title").notNull(),
    subtitle: text("subtitle"),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    category: text("category").notNull().default("culture"),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    price: integer("price").notNull(),
    originPrice: integer("origin_price"),
    stubDiscount: integer("stub_discount").notNull().default(0), // 票根立减（分）
    specs: jsonb("specs").$type<ProductSpecs>().notNull().default({ sizes: [], colors: [] }),
    stock: integer("stock").notNull().default(0),
    sold: integer("sold").notNull().default(0),
    delivery: jsonb("delivery").$type<string[]>().notNull().default(["express"]),
    detail: text("detail"),
    /** on | off */
    status: text("status").notNull().default("on"),
    rating: integer("rating").notNull().default(49), // 4.9 * 10
    reviews: integer("reviews").notNull().default(0),
    createdAt: createdAt(),
  },
  (t) => [index("products_org_idx").on(t.orgId)],
);

export const cartItems = pgTable("cart_items", {
  id: serial("id").primaryKey(),
  userId: integer("user_id").notNull(),
  productId: integer("product_id").notNull(),
  spec: text("spec").notNull().default(""),
  qty: integer("qty").notNull().default(1),
  checked: boolean("checked").notNull().default(true),
  createdAt: createdAt(),
});

/* ───────────────────────── Orders & tickets ───────────────────────── */

export const orders = pgTable(
  "orders",
  {
    id: serial("id").primaryKey(),
    orderNo: text("order_no").notNull(),
    userId: integer("user_id").notNull(),
    /** event | mall */
    kind: text("kind").notNull(),
    orgId: integer("org_id"),
    eventId: integer("event_id"),
    ticketTypeId: integer("ticket_type_id"),
    identity: text("identity"), // athlete | audience | parent
    quantity: integer("quantity").notNull().default(1),
    teamName: text("team_name"),
    remark: text("remark"),
    extra: jsonb("extra").$type<Record<string, string>>().notNull().default({}),
    amount: integer("amount").notNull(), // 商品/票面总额
    discount: integer("discount").notNull().default(0),
    pointsUsed: integer("points_used").notNull().default(0),
    payAmount: integer("pay_amount").notNull(),
    couponId: integer("coupon_id"),
    /** pending | paid | shipped | completed | cancelled | refunding | refunded */
    status: text("status").notNull().default("pending"),
    /** none | pending | approved | rejected */
    auditStatus: text("audit_status").notNull().default("none"),
    auditReason: text("audit_reason"),
    delivery: text("delivery"),
    address: jsonb("address").$type<AddressInfo | null>(),
    trackingNo: text("tracking_no"),
    payMethod: text("pay_method"),
    /** 微信支付交易号 transaction_id */
    payTradeNo: text("pay_trade_no"),
    paidAt: ts("paid_at"),
    expireAt: ts("expire_at"),
    refundAmount: integer("refund_amount"),
    refundReason: text("refund_reason"),
    refundedAt: ts("refunded_at"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("orders_no_idx").on(t.orderNo),
    index("orders_user_idx").on(t.userId),
    index("orders_event_idx").on(t.eventId),
  ],
);

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  productId: integer("product_id").notNull(),
  title: text("title").notNull(),
  image: text("image"),
  spec: text("spec"),
  price: integer("price").notNull(),
  qty: integer("qty").notNull(),
});

/** Snapshot of the participants attached to an event order */
export const orderParticipants = pgTable("order_participants", {
  id: serial("id").primaryKey(),
  orderId: integer("order_id").notNull(),
  participantId: integer("participant_id"),
  name: text("name").notNull(),
  idNoMasked: text("id_no_masked"),
  phone: text("phone"),
  gender: text("gender"),
  age: integer("age"),
  isCaptain: boolean("is_captain").notNull().default(false),
});

/** 电子票 / 核销凭证（赛事票 + 商城自提券） */
export const tickets = pgTable(
  "tickets",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull(),
    /** event | pickup */
    kind: text("kind").notNull().default("event"),
    orderId: integer("order_id").notNull(),
    userId: integer("user_id").notNull(),
    orgId: integer("org_id").notNull(), // who is allowed to verify
    eventId: integer("event_id"),
    ticketTypeId: integer("ticket_type_id"),
    title: text("title").notNull(),
    typeName: text("type_name").notNull(),
    holderName: text("holder_name").notNull(),
    holderIdMasked: text("holder_id_masked"),
    session: text("session"),
    seat: text("seat"),
    validFrom: ts("valid_from"),
    validUntil: ts("valid_until"),
    /** unused | used | expired | refunded */
    status: text("status").notNull().default("unused"),
    usedAt: ts("used_at"),
    usedBy: integer("used_by"),
    usedGate: text("used_gate"),
    createdAt: createdAt(),
  },
  (t) => [
    uniqueIndex("tickets_code_idx").on(t.code),
    index("tickets_user_idx").on(t.userId),
    index("tickets_order_idx").on(t.orderId),
  ],
);

/** 核销记录（成功 + 失败） */
export const verifications = pgTable(
  "verifications",
  {
    id: serial("id").primaryKey(),
    code: text("code").notNull(),
    ticketId: integer("ticket_id"),
    orgId: integer("org_id"),
    operatorId: integer("operator_id").notNull(),
    success: boolean("success").notNull(),
    reason: text("reason"),
    gate: text("gate"),
    createdAt: createdAt(),
  },
  (t) => [index("verifications_org_idx").on(t.orgId)],
);

export const coupons = pgTable(
  "coupons",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    title: text("title").notNull(),
    /** event | mall | all */
    scope: text("scope").notNull().default("all"),
    /** coupon | stub (票根福利券) */
    source: text("source").notNull().default("coupon"),
    amount: integer("amount").notNull(),
    minSpend: integer("min_spend").notNull().default(0),
    usedAt: ts("used_at"),
    expireAt: ts("expire_at").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("coupons_user_idx").on(t.userId)],
);

export const certificates = pgTable("certificates", {
  id: serial("id").primaryKey(),
  certNo: text("cert_no").notNull(),
  userId: integer("user_id").notNull(),
  eventId: integer("event_id").notNull(),
  participantName: text("participant_name").notNull(),
  groupName: text("group_name").notNull(),
  award: text("award").notNull(),
  score: text("score"),
  matchDate: ts("match_date"),
  issuedBy: integer("issued_by"),
  createdAt: createdAt(),
});

/* ───────────────────────── Community ───────────────────────── */

export const posts = pgTable(
  "posts",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    /** post | buddy */
    kind: text("kind").notNull().default("post"),
    content: text("content").notNull(),
    images: jsonb("images").$type<string[]>().notNull().default([]),
    isVideo: boolean("is_video").notNull().default(false),
    topics: jsonb("topics").$type<string[]>().notNull().default([]),
    city: text("city"),
    location: text("location"),
    eventId: integer("event_id"),
    // buddy (找搭子) fields
    buddySport: text("buddy_sport"),
    buddyTime: ts("buddy_time"),
    buddyPeople: integer("buddy_people"),
    pinned: boolean("pinned").notNull().default(false),
    likes: integer("likes").notNull().default(0),
    comments: integer("comments").notNull().default(0),
    favorites: integer("favorites").notNull().default(0),
    shares: integer("shares").notNull().default(0),
    views: integer("views").notNull().default(0),
    /** normal | hidden */
    status: text("status").notNull().default("normal"),
    createdAt: createdAt(),
  },
  (t) => [index("posts_user_idx").on(t.userId)],
);

export const comments = pgTable(
  "comments",
  {
    id: serial("id").primaryKey(),
    postId: integer("post_id").notNull(),
    userId: integer("user_id").notNull(),
    content: text("content").notNull(),
    likes: integer("likes").notNull().default(0),
    city: text("city"),
    status: text("status").notNull().default("normal"),
    createdAt: createdAt(),
  },
  (t) => [index("comments_post_idx").on(t.postId)],
);

export const postLikes = pgTable(
  "post_likes",
  { userId: integer("user_id").notNull(), postId: integer("post_id").notNull(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const postFavorites = pgTable(
  "post_favorites",
  { userId: integer("user_id").notNull(), postId: integer("post_id").notNull(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.userId, t.postId] })],
);

export const follows = pgTable(
  "follows",
  { followerId: integer("follower_id").notNull(), followeeId: integer("followee_id").notNull(), createdAt: createdAt() },
  (t) => [primaryKey({ columns: [t.followerId, t.followeeId] })],
);

export const topics = pgTable("topics", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  hot: boolean("hot").notNull().default(false),
  discussions: integer("discussions").notNull().default(0),
  sort: integer("sort").notNull().default(10),
});

/* ───────────────────────── Messaging & ops ───────────────────────── */

export const messages = pgTable(
  "messages",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    category: text("category").notNull(),
    title: text("title").notNull(),
    content: text("content").notNull(),
    link: text("link"),
    pinned: boolean("pinned").notNull().default(false),
    readAt: ts("read_at"),
    createdAt: createdAt(),
  },
  (t) => [index("messages_user_idx").on(t.userId)],
);

export const banners = pgTable("banners", {
  id: serial("id").primaryKey(),
  /** home | mall */
  position: text("position").notNull().default("home"),
  title: text("title").notNull(),
  image: text("image").notNull(),
  link: text("link"),
  sort: integer("sort").notNull().default(10),
  enabled: boolean("enabled").notNull().default(true),
  createdAt: createdAt(),
});

export const eventTags = pgTable("event_tags", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  sort: integer("sort").notNull().default(10),
  enabled: boolean("enabled").notNull().default(true),
});

/** Admin / organizer audit log */
export const auditLogs = pgTable("audit_logs", {
  id: serial("id").primaryKey(),
  operatorId: integer("operator_id").notNull(),
  action: text("action").notNull(),
  target: text("target").notNull(),
  detail: text("detail"),
  createdAt: createdAt(),
});

/* ───────────────────────── 全国产业资源对接平台 ───────────────────────── */

/** 产业链三段（上游 / 中游 / 下游） */
export type ChainStage = { title: string; desc: string };
export type CompanyCert = { name: string; kind: "license" | "hightech" | "iso" | "patent" | "other" };

export const indProvinces = pgTable(
  "ind_provinces",
  {
    id: serial("id").primaryKey(),
    /** URL slug, e.g. guangdong */
    code: text("code").notNull(),
    name: text("name").notNull(),
    /** 简称：粤 */
    abbr: text("abbr").notNull(),
    /** 列表索引字母（拼音首字母） */
    letter: text("letter").notNull(),
    slogan: text("slogan").notNull().default(""),
    leadIndustry: text("lead_industry").notNull(),
    /** 优势产业 */
    industries: jsonb("industries").$type<string[]>().notNull().default([]),
    parkCount: integer("park_count").notNull().default(0),
    /** 重点企业数量（统计口径） */
    companyStat: integer("company_stat").notNull().default(0),
    govUrl: text("gov_url"),
    hot: boolean("hot").notNull().default(false),
    /** 城市剪影配色 0-359 */
    hue: integer("hue").notNull().default(220),
    sort: integer("sort").notNull().default(100),
  },
  (t) => [uniqueIndex("ind_provinces_code_idx").on(t.code)],
);

export const indCities = pgTable(
  "ind_cities",
  {
    id: serial("id").primaryKey(),
    provinceId: integer("province_id").notNull(),
    name: text("name").notNull(),
    /** 列表标签：电子信息 / AI / 芯片 */
    industries: jsonb("industries").$type<string[]>().notNull().default([]),
    leadIndustry: text("lead_industry").notNull(),
    featureIndustry: text("feature_industry").notNull().default(""),
    chainPosition: text("chain_position").notNull().default(""),
    /** 产业规模：2.8 万亿 */
    scale: text("scale").notNull().default(""),
    parkCount: integer("park_count").notNull().default(0),
    keyProducts: text("key_products").notNull().default(""),
    chain: jsonb("chain").$type<{ up: ChainStage; mid: ChainStage; down: ChainStage }>(),
    /** 核心企业数量（统计口径） */
    coreStat: integer("core_stat").notNull().default(0),
    hue: integer("hue").notNull().default(220),
    sort: integer("sort").notNull().default(100),
  },
  (t) => [index("ind_cities_province_idx").on(t.provinceId)],
);

export const indCompanies = pgTable(
  "ind_companies",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    /** 文字 Logo，如 HUAWEI */
    logoText: text("logo_text").notNull(),
    logoColor: text("logo_color").notNull().default("#1f63ff"),
    logo: text("logo"),
    provinceId: integer("province_id").notNull(),
    cityId: integer("city_id"),
    district: text("district"),
    /** 行业类型（筛选口径） */
    industry: text("industry").notNull(),
    /** 主营：通信设备 / 智能终端 */
    products: jsonb("products").$type<string[]>().notNull().default([]),
    /** 高新企业 / 龙头企业 / 专精特新 / 规模以上 */
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    foundedYear: integer("founded_year"),
    employees: integer("employees").notNull().default(0),
    plantArea: text("plant_area"),
    capacity: text("capacity"),
    intro: text("intro").notNull().default(""),
    certificates: jsonb("certificates").$type<CompanyCert[]>().notNull().default([]),
    contactName: text("contact_name"),
    contactPhone: text("contact_phone"),
    website: text("website"),
    /** 首页推荐 */
    recommended: boolean("recommended").notNull().default(false),
    /** 省级龙头（省份页代表企业） */
    provinceLeader: boolean("province_leader").notNull().default(false),
    /** listed | hidden */
    status: text("status").notNull().default("listed"),
    views: integer("views").notNull().default(0),
    sort: integer("sort").notNull().default(100),
    createdAt: createdAt(),
  },
  (t) => [index("ind_companies_province_idx").on(t.provinceId), index("ind_companies_city_idx").on(t.cityId)],
);

/** 收藏 / 浏览历史：targetType = company | city */
export const indFavorites = pgTable(
  "ind_favorites",
  {
    userId: integer("user_id").notNull(),
    targetType: text("target_type").notNull(),
    targetId: integer("target_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.targetType, t.targetId] })],
);

export const indViews = pgTable(
  "ind_views",
  {
    userId: integer("user_id").notNull(),
    targetType: text("target_type").notNull(),
    targetId: integer("target_id").notNull(),
    viewedAt: ts("viewed_at").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.targetType, t.targetId] })],
);

/** 查看企业电话记录（用于限流与审计） */
export const indPhoneViews = pgTable(
  "ind_phone_views",
  {
    id: serial("id").primaryKey(),
    userId: integer("user_id").notNull(),
    companyId: integer("company_id").notNull(),
    createdAt: createdAt(),
  },
  (t) => [index("ind_phone_views_user_idx").on(t.userId, t.createdAt)],
);

/** 供需发布 / 对接申请 / 数据纠错 */
export const indDemands = pgTable(
  "ind_demands",
  {
    id: serial("id").primaryKey(),
    no: text("no").notNull(),
    userId: integer("user_id").notNull(),
    /** buy 采购方 | supply 产业方 | correction 数据纠错 */
    kind: text("kind").notNull(),
    description: text("description").notNull(),
    provinceId: integer("province_id"),
    cityId: integer("city_id"),
    region: text("region"),
    companyId: integer("company_id"),
    companyName: text("company_name"),
    contactName: text("contact_name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    /** pending 待处理 | contacted 已对接 | closed 已关闭 */
    status: text("status").notNull().default("pending"),
    adminNote: text("admin_note"),
    handledAt: ts("handled_at"),
    createdAt: createdAt(),
  },
  (t) => [index("ind_demands_user_idx").on(t.userId), uniqueIndex("ind_demands_no_idx").on(t.no)],
);

export type User = typeof users.$inferSelect;
export type Participant = typeof participants.$inferSelect;
export type Organization = typeof organizations.$inferSelect;
export type Event = typeof events.$inferSelect;
export type TicketType = typeof ticketTypes.$inferSelect;
export type EventProduct = typeof eventProducts.$inferSelect;
export type Product = typeof products.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type OrderItem = typeof orderItems.$inferSelect;
export type OrderParticipant = typeof orderParticipants.$inferSelect;
export type Ticket = typeof tickets.$inferSelect;
export type Coupon = typeof coupons.$inferSelect;
export type Post = typeof posts.$inferSelect;
export type Comment = typeof comments.$inferSelect;
export type Message = typeof messages.$inferSelect;
export type Certificate = typeof certificates.$inferSelect;
export type Banner = typeof banners.$inferSelect;
export type Address = typeof addresses.$inferSelect;
export type IndProvince = typeof indProvinces.$inferSelect;
export type IndCity = typeof indCities.$inferSelect;
export type IndCompany = typeof indCompanies.$inferSelect;
export type IndDemand = typeof indDemands.$inferSelect;
