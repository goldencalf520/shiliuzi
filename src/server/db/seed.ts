/**
 * Demo seed data modelled on the 石榴籽 product prototype.
 * All dates are relative to "now" so the demo always has open / upcoming / ended events.
 */
import { sql } from "drizzle-orm";
import type { DB } from "./index";
import * as s from "./schema";
import { hashIdNo, newOrderNo, newTicketCode } from "../ids";
import { maskIdNo, parseBirth, parseGender, withCheckDigit } from "@/shared/idcard";
import type { Sponsor } from "@/shared/types";
import { DEFAULT_AGREEMENT } from "@/shared/defaults";
import { seedIndustry, seedIndustryIfEmpty } from "./seed-industry";

export { DEFAULT_AGREEMENT };

const DAY = 86400000;
const HOUR = 3600000;
const CST = 8 * HOUR;

/** CST wall-clock date `days` from today at hh:mm */
export function dayAt(days: number, hh = 9, mm = 0): Date {
  const now = Date.now();
  const cstMidnight = Math.floor((now + CST) / DAY) * DAY - CST;
  return new Date(cstMidnight + days * DAY + hh * HOUR + mm * 60000);
}

const img = (n: string) => `/images/${n}.webp`;

const DEFAULT_NOTICES = ["入场需出示电子票与本人证件", "报名成功后不可转让", "未成年人需监护人陪同"];
const DEFAULT_DISCLAIMER =
  "1. 参赛者需确保身体健康，适合参加本次活动。\n2. 活动期间如发生意外，组委会将提供必要的急救协助，但不承担其他赔偿责任。\n3. 主办方有权对赛事规则、赛程安排等进行调整，最终解释权归主办方所有。";
const DEFAULT_SPONSORS: Sponsor[] = [
  { name: "石榴籽运动", level: "冠名", intro: "让运动连接世界，让热爱闪闪发光。", enabled: true },
  { name: "天山乳业", level: "金牌", intro: "专业运动饮品，为每一次拼搏补充能量。", enabled: true },
];

type TT = Partial<typeof s.ticketTypes.$inferInsert> & { name: string; price: number; quota: number; sold?: number };

export async function seedIfEmpty(db: DB): Promise<boolean> {
  const rows = await db.select({ n: sql<number>`count(*)::int` }).from(s.users);
  // Databases seeded before the industry platform existed still get its demo data
  if ((rows[0]?.n ?? 0) > 0) return seedIndustryIfEmpty(db);
  await seed(db);
  return true;
}

export async function seed(db: DB) {
  /* ── users ── */
  const mkUser = async (v: typeof s.users.$inferInsert) => (await db.insert(s.users).values(v).returning())[0];

  const selfId = withCheckDigit("44010619880512003");
  const demo = await mkUser({
    phone: "13900005678",
    nickname: "石榴籽小将",
    city: "广州市",
    level: 4,
    points: 2150,
    realName: "张明",
    idNoMasked: maskIdNo(selfId),
    idNoHash: hashIdNo(selfId),
    faceVerified: true,
    realNameAt: dayAt(-160, 13, 5),
    bio: "热爱篮球的石榴籽",
  });
  const admin = await mkUser({ phone: "13800000000", nickname: "平台管理员", role: "admin", city: "广州市" });
  const orgOwner = await mkUser({ phone: "13800000001", nickname: "石榴籽体育", city: "广州市", level: 5 });
  const merchantOwner = await mkUser({ phone: "13800000002", nickname: "石榴籽优选", city: "广州市", level: 5 });
  const applicant = await mkUser({ phone: "13800000003", nickname: "水果铺老板张三", city: "北京市" });
  const org2Owner = await mkUser({ phone: "13800000004", nickname: "湾区体育", city: "深圳市" });

  const community = [];
  const names: [string, string, number][] = [
    ["阿不都的球场日记", "乌鲁木齐市", 3],
    ["买买提江", "乌鲁木齐市", 2],
    ["爱打球的米热", "乌鲁木齐市", 2],
    ["小石榴在发光", "广州市", 3],
    ["云汇街小飞侠", "广州市", 4],
    ["篮球少女阿宁", "广州市", 3],
    ["三分线外", "深圳市", 2],
    ["球场老狗", "广州市", 5],
    ["跑步的阿依", "佛山市", 2],
    ["羽球小王子", "北京市", 1],
  ];
  for (let i = 0; i < names.length; i++) {
    community.push(
      await mkUser({
        phone: `1370000${String(1000 + i)}`,
        nickname: names[i][0],
        city: names[i][1],
        level: names[i][2],
        points: 200 + i * 37,
      }),
    );
  }

  /* ── participants of the demo user ── */
  const mkP = async (userId: number, name: string, body17: string, phone: string, relation: string, extra: Partial<typeof s.participants.$inferInsert> = {}) => {
    const id = withCheckDigit(body17);
    return (
      await db
        .insert(s.participants)
        .values({
          userId,
          name,
          idNoMasked: maskIdNo(id),
          idNoHash: hashIdNo(id),
          birthDate: parseBirth(id)!,
          gender: parseGender(id),
          phone,
          relation,
          ...extra,
        })
        .returning()
    )[0];
  };
  const pSelf = await mkP(demo.id, "张明", "44010619880512003", "13900005678", "self", { isDefault: true, createdAt: dayAt(-170) });
  const pKid1 = await mkP(demo.id, "张小石", "44010620160311001", "13900005678", "family", { createdAt: dayAt(-168) });
  const pKid2 = await mkP(demo.id, "张小红", "44010620170522002", "13922462468", "family", { createdAt: dayAt(-166) });
  const pFriend = await mkP(demo.id, "李小刚", "44010620160907003", "13789108910", "friend", { verifyStatus: "verifying", createdAt: dayAt(-160) });
  await mkP(demo.id, "王颖", "44010620160118004", "15934563456", "family", { verifyStatus: "failed", createdAt: dayAt(-150) });

  /* ── organizations ── */
  const mkOrg = async (v: typeof s.organizations.$inferInsert) => (await db.insert(s.organizations).values(v).returning())[0];
  const org1 = await mkOrg({
    ownerId: orgOwner.id,
    type: "organizer",
    kind: "company",
    name: "石榴籽体育",
    category: "赛事运营",
    address: "广东省广州市黄埔区云汇天地 L1",
    contactName: "李经理",
    contactPhone: "13800000001",
    licenses: [{ name: "营业执照" }, { name: "法人身份证（正面）" }, { name: "法人身份证（反面）" }],
    bank: { method: "对公账户", bank: "中国建设银行股份有限公司广州黄埔支行", account: "4400 **** **** 6601" },
    partnerCode: "SLZ20240002",
    verified: true,
    status: "approved",
    reviewedAt: dayAt(-300),
    createdAt: dayAt(-310),
  });
  const org2 = await mkOrg({
    ownerId: org2Owner.id,
    type: "organizer",
    kind: "company",
    name: "湾区体育发展",
    category: "赛事运营",
    address: "广东省深圳市南山区",
    contactName: "陈经理",
    contactPhone: "13800000004",
    verified: true,
    status: "approved",
    reviewedAt: dayAt(-200),
    createdAt: dayAt(-205),
  });
  const shop = await mkOrg({
    ownerId: merchantOwner.id,
    type: "merchant",
    kind: "brand",
    name: "石榴籽优选旗舰店",
    category: "运动文创",
    address: "广州市黄埔区云汇天地 L1-08",
    contactName: "王店长",
    contactPhone: "13800000002",
    licenses: [{ name: "营业执照" }, { name: "品牌授权书" }],
    bank: { method: "对公账户", bank: "招商银行广州分行", account: "6225 **** **** 1024" },
    partnerCode: "SLZ20240001",
    verified: true,
    status: "approved",
    reviewedAt: dayAt(-280),
    createdAt: dayAt(-290),
  });
  await mkOrg({
    ownerId: applicant.id,
    type: "merchant",
    kind: "individual",
    name: "石榴籽水果铺",
    category: "水果生鲜 > 水果",
    address: "北京市朝阳区望京街道望京SOHO T1-0501",
    contactName: "张三",
    contactPhone: "13800000003",
    licenses: [{ name: "营业执照" }, { name: "法人身份证（正面）" }, { name: "法人身份证（反面）" }, { name: "食品经营许可证" }],
    bank: { method: "对公账户", bank: "中国建设银行股份有限公司北京望京支行", account: "1105 **** **** 8888" },
    status: "pending",
    createdAt: dayAt(-1, 10, 30),
  });

  /* ── events ── */
  type EV = typeof s.events.$inferInsert;
  const mkEvent = async (v: EV, tts: TT[]) => {
    const ev = (
      await db
        .insert(s.events)
        .values({
          notices: DEFAULT_NOTICES,
          disclaimer: DEFAULT_DISCLAIMER,
          agreement: { ...DEFAULT_AGREEMENT, title: `${v.title} 参赛协议`, updatedAt: "2026-04-20" },
          sponsors: DEFAULT_SPONSORS,
          publishedAt: v.status === "published" ? dayAt(-30) : undefined,
          ...v,
        })
        .returning()
    )[0];
    let sort = 10;
    const types = [];
    for (const t of tts) {
      const sold = t.sold ?? 0;
      types.push(
        (
          await db
            .insert(s.ticketTypes)
            .values({
              eventId: ev.id,
              sort: (sort += 10),
              saleStartAt: ev.regStartAt,
              saleEndAt: t.kind === "audience" || t.kind === "vip" ? ev.endAt : ev.regEndAt,
              ...t,
              price: Math.round(t.price * 100),
              stock: t.quota === 0 ? 99999 : Math.max(0, t.quota - sold),
              sold,
            })
            .returning()
        )[0],
      );
    }
    return { ev, types };
  };

  const intro = (title: string) =>
    `${title}即将热力开启！本次赛事汇聚城市各路篮球好手与青少年球员，以球会友、以赛促学，用运动连接各族群众，让石榴籽紧紧抱在一起。\n\n规则说明：\n1. 比赛采用中国篮球协会最新竞赛规则。\n2. 每队报名 3-5 人，比赛上场 3 人。\n3. 常规时间 10 分钟或先得 21 分获胜。\n4. 现场观众请遵守秩序，文明观赛。`;

  const e1 = await mkEvent(
    {
      orgId: org1.id,
      title: "石榴籽杯·云汇街 BA 启幕赛",
      subtitle: "3×3 青少年篮球赛 · 少年当燃 热爱不止",
      cover: img("event-detail-hero"),
      sport: "basketball",
      mode: "mixed",
      realnameMode: "idcard",
      province: "广东省",
      city: "广州市",
      district: "黄埔区",
      venue: "云汇街体育公园篮球场",
      address: "黄埔区云汇天地 L1 潮活领地篮球区",
      lat: "23.1811",
      lng: "113.4802",
      startAt: dayAt(25, 9),
      endAt: dayAt(29, 18),
      regStartAt: dayAt(-12, 10),
      regEndAt: dayAt(18, 23, 59),
      status: "published",
      featured: true,
      views: 12860,
      intro: intro("石榴籽杯·云汇街 BA 启幕赛"),
      gallery: [img("event-card-1"), img("event-card-2"), img("post-detail"), img("post-1")],
      tags: ["青少年篮球", "3×3", "社区赛事", "民族团结", "街 BA"],
      groups: [
        { code: "U8", name: "趣味篮球", ages: "5-8岁" },
        { code: "U10", name: "半场 3×3", ages: "9-10岁" },
        { code: "U12", name: "全场 3×3", ages: "11-12岁" },
      ],
      schedule: [
        { date: dayAt(25).toISOString(), title: "开幕式 · 小组赛" },
        { date: dayAt(26).toISOString(), title: "小组赛 · 淘汰赛" },
        { date: dayAt(27).toISOString(), title: "淘汰赛 · 半决赛" },
        { date: dayAt(28).toISOString(), title: "决赛 · 颁奖典礼" },
        { date: dayAt(29).toISOString(), title: "训练营 · 互动活动" },
      ],
      zones: [
        { name: "主赛场", desc: "比赛核心区", image: img("zone-main") },
        { name: "市集区", desc: "品牌互动市集", image: img("zone-market") },
        { name: "茶歇区", desc: "休息补给区", image: img("zone-tea") },
        { name: "VIP 区", desc: "专属观赛区", image: img("zone-vip") },
      ],
    },
    [
      { name: "U8 趣味篮球组", kind: "athlete", mode: "individual", price: 88, quota: 80, sold: 44, minAge: 5, maxAge: 8, desc: "含参赛权益包", extraFields: [{ name: "学校名称", required: true }] },
      {
        name: "U10 半场 3×3 组",
        kind: "athlete",
        mode: "team",
        price: 199,
        quota: 64,
        sold: 46,
        teamMin: 3,
        teamMax: 4,
        minAge: 9,
        maxAge: 10,
        needQualification: true,
        qualificationReq: "需上传学生证、监护人同意书、健康承诺书",
        extraFields: [
          { name: "学校名称", required: true },
          { name: "队伍名称", required: true },
          { name: "紧急联系人电话", required: true },
        ],
        refundRule: { type: "before_deadline", ratio: 80 },
      },
      { name: "U12 全场 3×3 组", kind: "athlete", mode: "team", price: 299, quota: 48, sold: 40, teamMin: 3, teamMax: 5, minAge: 11, maxAge: 12, needQualification: true, qualificationReq: "需上传学生证、监护人同意书" },
      { name: "观众票", kind: "audience", mode: "individual", price: 39, quota: 0, sold: 356, desc: "单日票 · 全天通用", refundRule: { type: "before_start", ratio: 100, hours: 24 } },
      { name: "亲子票", kind: "family", mode: "individual", price: 69, quota: 200, sold: 88, desc: "1大1小 · 亲子互动区" },
      { name: "VIP 票", kind: "vip", mode: "individual", price: 199, quota: 60, sold: 60, desc: "专属观赛区 · 含纪念品", refundRule: { type: "none", ratio: 0 } },
    ],
  );

  const quick = (
    orgId: number,
    title: string,
    cover: string,
    city: string,
    district: string,
    venue: string,
    start: number,
    opts: Partial<EV> = {},
  ): EV => ({
    orgId,
    title,
    cover: img(cover),
    sport: "basketball",
    mode: "compete",
    realnameMode: "idcard",
    province: city === "北京市" ? "北京市" : city === "上海市" ? "上海市" : "广东省",
    city,
    district,
    venue,
    address: `${district}${venue}`,
    startAt: dayAt(start, 9),
    endAt: dayAt(start + 1, 18),
    regStartAt: dayAt(Math.min(start - 20, -3), 10),
    regEndAt: dayAt(start - 3, 23, 59),
    status: "published",
    intro: intro(title),
    tags: ["青少年篮球", "3×3"],
    groups: [{ code: "OPEN", name: "公开组", ages: "16岁以上" }],
    schedule: [
      { date: dayAt(start).toISOString(), title: "小组赛" },
      { date: dayAt(start + 1).toISOString(), title: "决赛 · 颁奖" },
    ],
    ...opts,
  });

  const e2 = await mkEvent(quick(org1.id, "2026 广州城市 3×3 篮球挑战赛", "event-card-2", "广州市", "天河区", "广州体育馆南广场", 12, { featured: true, views: 5620 }), [
    { name: "公开组 3×3", kind: "athlete", mode: "team", price: 129, quota: 96, sold: 58, teamMin: 3, teamMax: 4 },
    { name: "观众票", kind: "audience", price: 29, quota: 0, sold: 798 },
  ]);
  const e3 = await mkEvent(
    quick(org2.id, "粤港澳大湾区篮球邀请赛", "event-card-3", "广州市", "天河区", "广州国际体育演艺中心", 8, {
      mode: "watch",
      realnameMode: "phone",
      featured: true,
      views: 9102,
      tags: ["城市运动", "热门推荐"],
    }),
    [
      { name: "看台票", kind: "audience", price: 199, quota: 800, sold: 800 },
      { name: "VIP 票", kind: "vip", price: 399, quota: 100, sold: 100 },
    ],
  );
  const e4 = await mkEvent(quick(org2.id, "湾区 U12 3×3 挑战赛", "event-u12-bay", "深圳市", "南山区", "南山文体中心", 15, { tags: ["青少年篮球", "3×3"], groups: [{ code: "U12", name: "3×3", ages: "11-12岁" }] }), [
    { name: "U12 3×3 组", kind: "athlete", mode: "team", price: 88, quota: 32, sold: 30, teamMin: 3, teamMax: 4, minAge: 11, maxAge: 12 },
  ]);
  const e5 = await mkEvent(
    quick(org1.id, "海珠亲子运动会", "event-haizhu-family", "广州市", "海珠区", "海珠湿地公园", 20, {
      sport: "family",
      mode: "mixed",
      realnameMode: "phone",
      subtitle: "趣味运动 · 亲子同乐",
      tags: ["亲子观赛", "城市运动"],
      groups: [{ code: "FAM", name: "家庭组", ages: "3-12岁" }],
    }),
    [
      { name: "家庭组（1大1小）", kind: "family", price: 68, quota: 300, sold: 146 },
      { name: "家庭组（2大1小）", kind: "family", price: 98, quota: 200, sold: 102 },
    ],
  );
  const e6 = await mkEvent(
    quick(org1.id, "广州夜跑嘉年华", "event-night-run", "广州市", "海珠区", "广州塔南广场", -45, { sport: "running", mode: "compete", realnameMode: "idcard", tags: ["城市运动"], groups: [{ code: "5K", name: "欢乐跑", ages: "12岁以上" }] }),
    [{ name: "5KM 欢乐跑", kind: "athlete", price: 59, quota: 2000, sold: 1520 }],
  );
  const e7 = await mkEvent(
    quick(org2.id, "粤港澳青少年游泳锦标赛", "event-swim", "佛山市", "顺德区", "顺德体育中心游泳馆", -20, { sport: "swimming", tags: ["青少年篮球"], groups: [{ code: "U14", name: "青少年组", ages: "10-14岁" }] }),
    [{ name: "观赛票", kind: "audience", price: 120, quota: 600, sold: 420 }],
  );
  const e8 = await mkEvent(quick(org1.id, "黄埔青少年 3×3 篮球公开赛", "event-near-1", "广州市", "黄埔区", "大沙东篮球场", 6), [
    { name: "U14 3×3 组", kind: "athlete", mode: "team", price: 79, quota: 48, sold: 21, teamMin: 3, teamMax: 4 },
    { name: "观众票", kind: "audience", price: 19, quota: 0, sold: 120 },
  ]);
  const e9 = await mkEvent(quick(org1.id, "天河社区篮球嘉年华", "event-near-2", "广州市", "天河区", "体育东篮球场", 4, { mode: "mixed", tags: ["社区赛事", "市集联动"] }), [
    { name: "嘉年华门票", kind: "audience", price: 39, quota: 500, sold: 233 },
  ]);
  const e10 = await mkEvent(quick(org2.id, "广州城市周末挑战赛", "event-near-3", "广州市", "海珠区", "晓港公园篮球场", 9, { mode: "watch", realnameMode: "phone" }), [
    { name: "观众票", kind: "audience", price: 69, quota: 300, sold: 120 },
  ]);
  const e11 = await mkEvent(quick(org1.id, "石榴籽杯·城市青少年篮球赛", "event-city-youth", "深圳市", "福田区", "深圳市体育中心", 30, { regStartAt: dayAt(-5, 9), featured: true }), [
    { name: "U12 组", kind: "athlete", mode: "team", price: 199, quota: 128, sold: 60, teamMin: 3, teamMax: 5, minAge: 11, maxAge: 12 },
    { name: "U14 组", kind: "athlete", mode: "team", price: 199, quota: 128, sold: 52, teamMin: 3, teamMax: 5, minAge: 13, maxAge: 14 },
    { name: "观众票", kind: "audience", price: 29, quota: 0, sold: 328 },
  ]);
  const e12 = await mkEvent(quick(org1.id, "石榴籽3X3城市挑战赛·广州站", "event-3x3-gz", "广州市", "越秀区", "越秀体育公园", 2, { mode: "watch", realnameMode: "phone", regEndAt: dayAt(2, 8) }), [
    { name: "观众票", kind: "audience", price: 49, quota: 600, sold: 256 },
  ]);
  const e13 = await mkEvent(
    quick(org1.id, "石榴籽暑期青少年篮球训练营", "event-camp", "佛山市", "禅城区", "佛山岭南明珠体育馆", -60, { mode: "compete", tags: ["暑期营", "青少年篮球"], endAt: dayAt(-56, 17) }),
    [{ name: "训练营名额", kind: "athlete", price: 599, quota: 240, sold: 236, minAge: 8, maxAge: 14 }],
  );
  const e14 = await mkEvent(
    quick(org1.id, "石榴籽女子篮球友谊赛", "event-women", "深圳市", "南山区", "南山体育馆", 40, {
      status: "draft",
      notices: [],
      intro: null,
      tags: [],
      publishedAt: undefined,
    }),
    [],
  );
  const e15 = await mkEvent(quick(org1.id, "爱我石榴籽·青少年3V3篮球赛", "event-3v3-bj", "北京市", "朝阳区", "体育中心小篮球馆", 14, { tags: ["青少年篮球", "3×3", "民族团结"] }), [
    { name: "U12 3V3 组", kind: "athlete", mode: "team", price: 159, quota: 64, sold: 22, teamMin: 3, teamMax: 4, needQualification: true, qualificationReq: "需上传学生证" },
    { name: "观众票", kind: "audience", price: 29, quota: 0, sold: 88 },
  ]);
  const e16 = await mkEvent(quick(org1.id, "爱我石榴籽亲子迷你马拉松", "event-marathon", "广州市", "天河区", "花城广场", -120, { sport: "running", tags: ["亲子观赛", "城市运动"], groups: [{ code: "OPEN", name: "男子公开组", ages: "16岁以上" }, { code: "FAM", name: "亲子组", ages: "5-12岁" }] }), [
    { name: "男子公开组", kind: "athlete", price: 99, quota: 800, sold: 780 },
    { name: "亲子组", kind: "family", price: 129, quota: 400, sold: 360 },
  ]);
  const e17 = await mkEvent(quick(org1.id, "羽毛球公开赛（北京站）", "event-badminton", "北京市", "海淀区", "首都体育馆", 22, { sport: "badminton", mode: "mixed", tags: ["城市运动"] }), [
    { name: "单打组", kind: "athlete", price: 120, quota: 128, sold: 70 },
    { name: "观赛票", kind: "audience", price: 30, quota: 0, sold: 210 },
  ]);
  const e18 = await mkEvent(
    quick(org1.id, "2026 城市篮球联赛总决赛", "event-card-1", "广州市", "黄埔区", "云汇天地体育中心", 35, {
      status: "pending",
      submittedAt: dayAt(-1, 16, 20),
      publishedAt: undefined,
      tags: ["街 BA", "热门推荐"],
    }),
    [
      { name: "看台票", kind: "audience", price: 99, quota: 1200 },
      { name: "内场 VIP", kind: "vip", price: 299, quota: 120 },
    ],
  );

  /* ── event products (带货) ── */
  // attached after products are created below

  /* ── products ── */
  const mkProduct = async (v: typeof s.products.$inferInsert) => (await db.insert(s.products).values(v).returning())[0];
  const P = (y: number) => Math.round(y * 100);
  const jersey = await mkProduct({
    orgId: shop.id,
    title: "石榴籽启幕赛限定球衣",
    subtitle: "透气速干 · 赛事同款",
    images: [img("product-jersey")],
    category: "jersey",
    tags: ["民族好物", "赛事限定", "可自提", "可快递"],
    price: P(199),
    originPrice: P(299),
    stubDiscount: P(30),
    specs: { sizes: ["S", "M", "L", "XL", "XXL"], colors: ["白色", "粉色"] },
    stock: 128,
    sold: 356,
    delivery: ["pickup", "express"],
    detail: "启幕热血 · 为梦开赛\n石榴籽启幕赛限定球衣，采用速干网眼面料，胸前石榴籽 IP 刺绣，背号 23 致敬每一位热爱篮球的你。",
    reviews: 156,
  });
  const keychain = await mkProduct({ orgId: shop.id, title: "石榴籽篮球钥匙扣", subtitle: "启幕赛限定", images: [img("product-keychain")], category: "toys", tags: ["票根专享"], price: P(39.9), stubDiscount: P(10), stock: 800, sold: 1200, delivery: ["pickup", "express"], reviews: 88 });
  const towel = await mkProduct({ orgId: shop.id, title: "启幕赛限定毛巾", subtitle: "吸汗速干 | 限定款", images: [img("product-towel")], category: "culture", tags: ["票根专享"], price: P(49.9), stubDiscount: P(15), stock: 500, sold: 823, delivery: ["express"], reviews: 64 });
  const mug = await mkProduct({ orgId: shop.id, title: "石榴籽马克杯", subtitle: "陶瓷杯身 | 350ml", images: [img("product-mug")], category: "culture", tags: ["票根专享"], price: P(59), stubDiscount: P(10), stock: 300, sold: 645, delivery: ["pickup", "express"], reviews: 41 });
  const ball = await mkProduct({ orgId: shop.id, title: "石榴籽主题篮球", subtitle: "7号标准球 | PU材质", images: [img("product-ball")], category: "toys", tags: ["票根专享"], price: P(129), stubDiscount: P(20), stock: 260, sold: 532, delivery: ["express"], reviews: 97 });
  const plush = await mkProduct({ orgId: shop.id, title: "石榴籽3D公仔玩偶 篮球款", subtitle: "规格：篮球款 25cm", images: [img("product-plush")], category: "toys", tags: ["7天无理由退货", "正品保障"], price: P(129), originPrice: P(159), stubDiscount: P(10), specs: { sizes: ["25cm", "40cm"], colors: ["篮球款"] }, stock: 420, sold: 980, delivery: ["pickup", "express"], reviews: 210 });
  await mkProduct({ orgId: shop.id, title: "阿克苏冰糖心苹果 5kg", subtitle: "助农直供 · 产地直发", images: ["emoji:🍎"], category: "farm", tags: ["助农产品"], price: P(59.9), originPrice: P(79.9), stock: 999, sold: 2310, delivery: ["express"] });
  await mkProduct({ orgId: shop.id, title: "和田大枣 特级 1kg", subtitle: "新疆和田 · 自然晾晒", images: ["emoji:🌰"], category: "farm", tags: ["助农产品"], price: P(45), stock: 999, sold: 1650, delivery: ["express"] });
  await mkProduct({ orgId: shop.id, title: "艾德莱斯绸丝巾", subtitle: "民族纹样 · 手工织造", images: ["emoji:🧣"], category: "ethnic", tags: ["民族好物"], price: P(168), stock: 120, sold: 230, delivery: ["express"] });
  await mkProduct({ orgId: shop.id, title: "新疆烤馕礼盒", subtitle: "市集人气 · 现烤现发", images: ["emoji:🫓"], category: "food", tags: ["市集美食"], price: P(39), stock: 300, sold: 890, delivery: ["pickup", "express"] });
  await mkProduct({ orgId: shop.id, title: "石榴籽帆布袋", subtitle: "运动文创 · 大容量", images: ["emoji:👜"], category: "culture", tags: ["运动文创"], price: P(35), stubDiscount: P(5), stock: 400, sold: 312, delivery: ["pickup", "express"] });

  await db.insert(s.eventProducts).values([
    { eventId: e1.ev.id, productId: jersey.id, spuId: "51020031", skuId: "51020031-RED-L", commissionRate: 10, sort: 20, ruleSnapshot: "赛事周边商品按支付成功后锁定佣金比例 10%，退款订单不参与分佣；结算时按实际完成订单核算。" },
    { eventId: e1.ev.id, productId: ball.id, spuId: "51020052", skuId: "0", commissionRate: 8, sort: 30, ruleSnapshot: "按 SPU 维度计佣 8%。" },
  ]);

  /* ── orders / tickets ── */
  const mkEventOrder = async (opts: {
    user: typeof demo;
    ev: typeof e1;
    ttIndex: number;
    holders: { name: string; idNoMasked?: string; age?: number; gender?: string; participantId?: number }[];
    status?: string;
    auditStatus?: string;
    teamName?: string;
    paidAt: Date;
    ticketStatus?: string;
    usedAt?: Date;
    identity?: string;
  }) => {
    const tt = opts.ev.types[opts.ttIndex];
    const qty = tt.mode === "team" ? 1 : opts.holders.length;
    const amount = tt.price * qty;
    const order = (
      await db
        .insert(s.orders)
        .values({
          orderNo: newOrderNo("SGZ", opts.paidAt),
          userId: opts.user.id,
          kind: "event",
          orgId: opts.ev.ev.orgId,
          eventId: opts.ev.ev.id,
          ticketTypeId: tt.id,
          identity: opts.identity ?? (tt.kind === "athlete" ? "athlete" : "audience"),
          quantity: qty,
          teamName: opts.teamName,
          amount,
          payAmount: amount,
          status: opts.status ?? "paid",
          auditStatus: opts.auditStatus ?? (tt.needQualification ? "pending" : "none"),
          payMethod: "wechat",
          paidAt: opts.paidAt,
          createdAt: new Date(opts.paidAt.getTime() - 60000),
        })
        .returning()
    )[0];
    for (let i = 0; i < opts.holders.length; i++) {
      const h = opts.holders[i];
      await db.insert(s.orderParticipants).values({
        orderId: order.id,
        participantId: h.participantId,
        name: h.name,
        idNoMasked: h.idNoMasked,
        age: h.age,
        gender: h.gender ?? "male",
        isCaptain: tt.mode === "team" && i === 0,
      });
      await db.insert(s.tickets).values({
        code: newTicketCode(),
        kind: "event",
        orderId: order.id,
        userId: opts.user.id,
        orgId: opts.ev.ev.orgId,
        eventId: opts.ev.ev.id,
        ticketTypeId: tt.id,
        title: opts.ev.ev.title,
        typeName: tt.name,
        holderName: h.name,
        holderIdMasked: h.idNoMasked,
        session: tt.kind === "athlete" ? "小组赛 · 第 3 场" : "全天通用",
        seat: tt.kind === "vip" ? "VIP 区 03 排 05 座" : tt.kind === "audience" ? `A区 ${10 + i}排 0${8 + i}号` : null,
        validFrom: opts.ev.ev.startAt,
        validUntil: opts.ev.ev.endAt,
        status: opts.ticketStatus ?? "unused",
        usedAt: opts.usedAt,
        usedGate: opts.usedAt ? "A区入口闸机 3号" : null,
        createdAt: opts.paidAt,
      });
    }
    return order;
  };

  const kid = (p: typeof pKid1, age: number) => ({ name: p.name, idNoMasked: p.idNoMasked, age, gender: p.gender, participantId: p.id });
  await mkEventOrder({ user: demo, ev: e1, ttIndex: 1, holders: [kid(pKid1, 10), kid(pKid2, 9), kid(pFriend, 10)], teamName: "云汇飞虎机械队", paidAt: dayAt(-3, 15, 26) });
  await mkEventOrder({ user: demo, ev: e3, ttIndex: 0, holders: [{ name: pSelf.name, idNoMasked: pSelf.idNoMasked, age: 38 }], paidAt: dayAt(-6, 9, 45) });
  await mkEventOrder({ user: demo, ev: e15, ttIndex: 1, holders: [{ name: pSelf.name, idNoMasked: pSelf.idNoMasked, age: 38 }], paidAt: dayAt(-2, 20, 15) });
  await mkEventOrder({
    user: demo,
    ev: e6,
    ttIndex: 0,
    holders: [{ name: pSelf.name, idNoMasked: pSelf.idNoMasked, age: 38 }],
    paidAt: dayAt(-70, 12),
    status: "completed",
    ticketStatus: "used",
    usedAt: dayAt(-45, 19, 35),
  });
  await mkEventOrder({ user: demo, ev: e13, ttIndex: 0, holders: [kid(pKid1, 10)], paidAt: dayAt(-80, 10), status: "completed", ticketStatus: "expired" });
  await mkEventOrder({
    user: demo,
    ev: e16,
    ttIndex: 0,
    holders: [{ name: pSelf.name, idNoMasked: pSelf.idNoMasked, age: 38 }],
    paidAt: dayAt(-140, 10),
    status: "completed",
    ticketStatus: "used",
    usedAt: dayAt(-120, 7, 12),
  });

  // Registrations from community users (for the organizer's 报名管理 list)
  const regNames = ["张子轩", "李欣怡", "王浩然", "刘雨桐", "陈思远", "黄梓涵", "周子墨", "吴雨萱"];
  for (let i = 0; i < regNames.length; i++) {
    const u = community[i % community.length];
    const tIdx = i % 4 === 0 ? 1 : i % 4 === 1 ? 3 : i % 4 === 2 ? 0 : 5;
    await mkEventOrder({
      user: u,
      ev: e1,
      ttIndex: tIdx,
      holders:
        e1.types[tIdx].mode === "team"
          ? [
              { name: regNames[i], age: 10 },
              { name: `${regNames[i][0]}队友`, age: 10 },
              { name: `${regNames[i][0]}小将`, age: 9 },
            ]
          : [{ name: regNames[i], age: tIdx === 0 ? 7 : 26, gender: i % 2 ? "female" : "male" }],
      teamName: e1.types[tIdx].mode === "team" ? `${regNames[i][0]}家少年队` : undefined,
      auditStatus: e1.types[tIdx].needQualification ? (i === 4 ? "approved" : "pending") : "none",
      paidAt: dayAt(-(i % 5) - 1, 10 + i, 15),
      ticketStatus: "unused",
    });
  }

  /* ── mall orders (merchant revenue trend over the last 7 days) ── */
  const catalog = [jersey, keychain, towel, mug, ball, plush];
  for (let d = 6; d >= 0; d--) {
    const count = 4 + ((d * 7) % 5);
    for (let k = 0; k < count; k++) {
      const u = community[(d + k) % community.length];
      const p = catalog[(d + k) % catalog.length];
      const qty = 1 + (k % 2);
      const created = dayAt(-d, 9 + k * 2, 10 + k);
      if (created.getTime() > Date.now()) continue;
      const pickup = k % 3 === 0 && (p.delivery as string[]).includes("pickup");
      const status = d === 0 ? (k % 2 ? "paid" : "pending") : d < 3 ? (pickup ? "paid" : "shipped") : "completed";
      const order = (
        await db
          .insert(s.orders)
          .values({
            orderNo: newOrderNo("SLZ", created),
            userId: u.id,
            kind: "mall",
            orgId: shop.id,
            amount: p.price * qty,
            payAmount: p.price * qty,
            status,
            delivery: pickup ? "pickup" : "express",
            address: pickup ? null : { name: u.nickname, phone: u.phone, region: "广东省广州市天河区", detail: "体育东路 88 号" },
            payMethod: status === "pending" ? null : "wechat",
            paidAt: status === "pending" ? null : created,
            expireAt: status === "pending" ? new Date(Date.now() + 15 * 60000) : null,
            createdAt: created,
          })
          .returning()
      )[0];
      await db.insert(s.orderItems).values({ orderId: order.id, productId: p.id, title: p.title, image: p.images[0], spec: "", price: p.price, qty });
      if (pickup && status !== "pending") {
        await db.insert(s.tickets).values({
          code: newTicketCode(),
          kind: "pickup",
          orderId: order.id,
          userId: u.id,
          orgId: shop.id,
          title: p.title,
          typeName: "到店自提",
          holderName: u.nickname,
          status: d >= 3 ? "used" : "unused",
          usedAt: d >= 3 ? created : null,
          validUntil: dayAt(30),
          createdAt: created,
        });
      }
    }
  }

  // demo user's mall order (pickup voucher, to try merchant verify)
  const myMall = (
    await db
      .insert(s.orders)
      .values({
        orderNo: newOrderNo("SLZ"),
        userId: demo.id,
        kind: "mall",
        orgId: shop.id,
        amount: plush.price,
        discount: P(22.68),
        pointsUsed: 268,
        payAmount: plush.price - P(22.68),
        status: "paid",
        delivery: "pickup",
        payMethod: "wechat",
        paidAt: dayAt(-1, 18, 30),
        createdAt: dayAt(-1, 18, 29),
      })
      .returning()
  )[0];
  await db.insert(s.orderItems).values({ orderId: myMall.id, productId: plush.id, title: plush.title, image: plush.images[0], spec: "篮球款 25cm", price: plush.price, qty: 1 });
  await db.insert(s.tickets).values({ code: "ET6666888812345678", kind: "pickup", orderId: myMall.id, userId: demo.id, orgId: shop.id, title: plush.title, typeName: "到店自提", holderName: "张明", validUntil: dayAt(30) });

  /* ── verification records ── */
  await db.insert(s.verifications).values([
    { code: "SLZ20240520123456", orgId: org1.id, operatorId: orgOwner.id, success: true, gate: "A区入口闸机 3号", createdAt: dayAt(0, 9, 12) },
    { code: "SLZ20240520234567", orgId: org1.id, operatorId: orgOwner.id, success: false, reason: "used", gate: "A区入口闸机 3号", createdAt: dayAt(0, 9, 30) },
    { code: "SLZ20240520345678", orgId: shop.id, operatorId: merchantOwner.id, success: true, gate: "石榴籽优选·云汇店", createdAt: dayAt(0, 11, 5) },
  ]);

  /* ── coupons ── */
  await db.insert(s.coupons).values([
    { userId: demo.id, title: "赛事报名立减券", scope: "event", amount: P(30), minSpend: P(200), expireAt: dayAt(60) },
    { userId: demo.id, title: "商城满100减20", scope: "mall", amount: P(20), minSpend: P(100), expireAt: dayAt(30) },
    { userId: demo.id, title: "票根福利券", scope: "mall", source: "stub", amount: P(10), minSpend: P(50), expireAt: dayAt(30) },
    { userId: demo.id, title: "通用满30减5", scope: "all", amount: P(5), minSpend: P(30), expireAt: dayAt(15) },
    { userId: demo.id, title: "观赛立减券", scope: "event", amount: P(10), minSpend: P(39), expireAt: dayAt(45) },
  ]);

  /* ── certificates ── */
  await db.insert(s.certificates).values([
    { certNo: "SLZ2024051800327", userId: demo.id, eventId: e16.ev.id, participantName: "张明", groupName: "男子公开组", award: "third", matchDate: e16.ev.startAt, issuedBy: orgOwner.id },
    { certNo: "SLZ2024071800128", userId: demo.id, eventId: e6.ev.id, participantName: "张明", groupName: "5KM 欢乐跑", award: "finisher", score: "28'36\"", matchDate: e6.ev.startAt, issuedBy: orgOwner.id },
  ]);

  /* ── addresses ── */
  await db.insert(s.addresses).values({ userId: demo.id, name: "石小榴", phone: "13888888888", region: "广东省广州市天河区", detail: "体育东路 88 号 石榴籽大厦 2001 室", isDefault: true });

  /* ── community ── */
  await db.insert(s.topics).values([
    { name: "云汇街BA", hot: true, discussions: 12000, sort: 1 },
    { name: "石榴籽运动家", hot: true, discussions: 8563, sort: 2 },
    { name: "找队友", discussions: 6421, sort: 3 },
    { name: "热血赛场", discussions: 3210, sort: 4 },
    { name: "亲子运动", discussions: 1860, sort: 5 },
  ]);
  const mkPost = async (v: typeof s.posts.$inferInsert) => (await db.insert(s.posts).values(v).returning())[0];
  const [abd, mmt, mire, xsl, fx, an, sfx, lg] = community;
  const p5 = await mkPost({
    userId: fx.id,
    content: "云汇街 BA 半决赛太燃了！最后时刻绝杀三分，全场沸腾！每一滴汗水都在发光，这就是篮球的魅力💪🏀",
    images: [img("post-detail"), img("event-card-1"), img("event-card-2")],
    topics: ["云汇街BA", "热血赛场"],
    city: "广州市",
    location: "云汇街·活力篮球公园",
    eventId: e1.ev.id,
    likes: 256,
    comments: 3,
    favorites: 120,
    shares: 36,
    views: 9800,
    createdAt: dayAt(0, 7),
  });
  await mkPost({ userId: abd.id, content: "云汇街BA太燃了！现场氛围直接拉满～", images: [img("post-1")], isVideo: true, topics: ["云汇街BA"], city: "乌鲁木齐市", likes: 256, views: 23000, eventId: e1.ev.id, createdAt: dayAt(-1, 20) });
  await mkPost({ userId: mmt.id, content: "日落球场的快乐🌅 和兄弟们的每一场都值得！", images: [img("post-2"), img("event-near-2"), img("event-near-3")], topics: ["石榴籽运动家"], city: "乌鲁木齐市", likes: 128, createdAt: dayAt(-1, 18) });
  await mkPost({ userId: mire.id, content: "找到了新球友，一起打球太开心啦！", images: [img("post-3")], isVideo: true, topics: ["找队友"], city: "乌鲁木齐市", likes: 98, views: 18000, createdAt: dayAt(-2, 19) });
  await mkPost({ userId: xsl.id, content: "羽毛球局走起！新馆环境超赞～", images: [img("post-4")], topics: ["石榴籽运动家"], city: "广州市", likes: 76, createdAt: dayAt(-2, 12) });
  await mkPost({ userId: an.id, content: "带娃参加海珠亲子运动会，小朋友玩疯了，明年还来！", images: [img("event-haizhu-family")], topics: ["亲子运动"], city: "广州市", likes: 64, eventId: e5.ev.id, createdAt: dayAt(-3, 16) });
  await mkPost({ userId: lg.id, content: "夜跑嘉年华完赛打卡，广州塔下的 5 公里太美了🏃", images: [img("event-night-run")], topics: ["石榴籽运动家"], city: "广州市", likes: 143, eventId: e6.ev.id, createdAt: dayAt(-4, 22) });
  await mkPost({
    userId: community[9].id,
    kind: "buddy",
    content: "周末羽毛球双打搭子，水平中等，欢迎一起来练球！",
    buddySport: "羽毛球",
    buddyTime: dayAt(4, 14),
    buddyPeople: 4,
    city: "乌鲁木齐市",
    location: "乌鲁木齐市体育馆",
    pinned: true,
    topics: ["找队友"],
    likes: 12,
    createdAt: dayAt(-1, 9),
  });
  await mkPost({
    userId: sfx.id,
    kind: "buddy",
    content: "天河周三晚篮球局缺 2 人，半场 3v3，来的扣 1",
    buddySport: "篮球",
    buddyTime: dayAt(2, 20),
    buddyPeople: 6,
    city: "广州市",
    location: "天河体育中心东门篮球场",
    topics: ["找队友"],
    likes: 8,
    createdAt: dayAt(0, 8),
  });
  await db.insert(s.comments).values([
    { postId: p5.id, userId: an.id, content: "现场氛围绝了！欢呼声一浪高过一浪🔥", likes: 18, city: "广东", createdAt: dayAt(0, 8) },
    { postId: p5.id, userId: sfx.id, content: "最后这球太冷静了！MVP 预定🏆", likes: 12, city: "广东", createdAt: dayAt(0, 8, 20) },
    { postId: p5.id, userId: lg.id, content: "防守也很关键，团队配合太棒了👏", likes: 9, city: "广东", createdAt: dayAt(0, 8, 45) },
  ]);
  await db.insert(s.follows).values([
    { followerId: demo.id, followeeId: fx.id },
    { followerId: demo.id, followeeId: lg.id },
  ]);

  /* ── messages ── */
  await db.insert(s.messages).values([
    { userId: demo.id, category: "event", title: "石榴籽杯·城市青少年篮球赛", content: "赛事报名即将截止，抓紧时间报名参赛吧！", link: `/events/${e11.ev.id}`, pinned: true, createdAt: dayAt(0, 9, 30) },
    { userId: demo.id, category: "order", title: "订单支付成功", content: `您购买的【${e15.ev.title}】订单已支付成功`, link: "/me/orders", createdAt: dayAt(-1, 20, 15) },
    { userId: demo.id, category: "community", title: "球友小明 回复了你的评论", content: "在帖子《训练打卡第7天》中回复了你", link: `/community/${p5.id}`, createdAt: dayAt(-1, 18, 42) },
    { userId: demo.id, category: "system", title: "平台服务升级通知", content: "为提升体验，系统将于本周六凌晨进行升级维护", createdAt: dayAt(-1, 12) },
    { userId: demo.id, category: "service", title: "客服会话消息", content: "您的咨询工单已有客服回复", createdAt: dayAt(-3, 10, 20) },
    { userId: demo.id, category: "event", title: "报名资质审核中", content: `您为「云汇飞虎机械队」提交的 ${e1.ev.title} 报名正在审核`, link: "/me/events", createdAt: dayAt(-3, 15, 30) },
    { userId: demo.id, category: "order", title: "票根福利券已到账", content: "已为你发放 1 张票根福利券，凭票根可享合作商家专属优惠", link: "/me/coupons", readAt: dayAt(-3), createdAt: dayAt(-3, 15, 27) },
  ]);

  /* ── ops config ── */
  await db.insert(s.banners).values([
    { position: "home", title: "石榴籽杯·云汇街 BA 启幕赛", image: img("home-banner"), link: `/events/${e1.ev.id}`, sort: 1 },
    { position: "home", title: "云汇街 BA 启幕赛", image: img("event-yunhui-ba"), link: `/events/${e1.ev.id}`, sort: 2 },
    { position: "home", title: "海珠亲子运动会", image: img("event-haizhu-family"), link: `/events/${e5.ev.id}`, sort: 3 },
    { position: "mall", title: "票根福利专区", image: img("mall-banner"), link: "/mall?stub=1", sort: 1 },
  ]);
  await db.insert(s.eventTags).values(
    ["青少年篮球", "3×3", "社区赛事", "民族团结", "街 BA", "亲子观赛", "城市运动", "暑期营", "市集联动", "热门推荐", "限时优惠", "官方认证"].map((name, i) => ({ name, sort: i + 1 })),
  );

  void [e2, e4, e7, e8, e9, e10, e12, e14, e17, e18, admin];

  await seedIndustry(db);
}
