import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql, type SQL } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { assert } from "../errors";
import { newOrderNo } from "../ids";
import { COMPANY_AGES, COMPANY_SCALES, DEMAND_DESC_MAX, INDUSTRIES, type DemandKind, type DemandStatus } from "@/shared/industry";
import type { SessionUser } from "../auth";

export type TargetType = "company" | "city";

/* ───────────────────────── 省份 / 市区 ───────────────────────── */

export async function listProvinces() {
  const db = await getDb();
  // Seed / insert order is pinyin order within a letter
  return db.select().from(s.indProvinces).orderBy(asc(s.indProvinces.letter), asc(s.indProvinces.id));
}

export async function listHotProvinces(limit = 6) {
  const db = await getDb();
  return db.select().from(s.indProvinces).where(eq(s.indProvinces.hot, true)).orderBy(asc(s.indProvinces.sort)).limit(limit);
}

export async function getProvince(code: string) {
  const db = await getDb();
  const [province] = await db.select().from(s.indProvinces).where(eq(s.indProvinces.code, code));
  if (!province) return null;
  const [cities, leaders, listed] = await Promise.all([
    db.select().from(s.indCities).where(eq(s.indCities.provinceId, province.id)).orderBy(asc(s.indCities.sort)),
    listCompanies({ provinceId: province.id, leaderFirst: true, limit: 4 }),
    db.$count(s.indCompanies, and(eq(s.indCompanies.provinceId, province.id), eq(s.indCompanies.status, "listed"))),
  ]);
  return { province, cities, leaders: leaders.rows, listed };
}

export async function getCity(id: number, userId?: number) {
  const db = await getDb();
  const [row] = await db.select({ city: s.indCities, province: s.indProvinces }).from(s.indCities).innerJoin(s.indProvinces, eq(s.indProvinces.id, s.indCities.provinceId)).where(eq(s.indCities.id, id));
  if (!row) return null;
  const favorited = userId ? await isFavorite(userId, "city", id) : false;
  return { ...row, favorited };
}

/* ───────────────────────── 企业 ───────────────────────── */

export type CompanyFilter = {
  q?: string;
  provinceId?: number;
  cityId?: number;
  industry?: string;
  tag?: string;
  scale?: string;
  age?: string;
  recommended?: boolean;
  leaderFirst?: boolean;
  limit?: number;
  offset?: number;
};

const companyCols = {
  company: s.indCompanies,
  provinceName: s.indProvinces.name,
  provinceCode: s.indProvinces.code,
  cityName: s.indCities.name,
};

function companyWhere(f: CompanyFilter): SQL | undefined {
  const c = s.indCompanies;
  const conds: (SQL | undefined)[] = [eq(c.status, "listed")];
  if (f.provinceId) conds.push(eq(c.provinceId, f.provinceId));
  if (f.cityId) conds.push(eq(c.cityId, f.cityId));
  if (f.industry) conds.push(or(eq(c.industry, f.industry), sql`${c.products}::text ilike ${`%${f.industry}%`}`));
  if (f.tag) conds.push(sql`${c.tags} @> ${JSON.stringify([f.tag])}::jsonb`);
  if (f.recommended) conds.push(eq(c.recommended, true));
  const scale = COMPANY_SCALES.find((x) => x.value === f.scale);
  if (scale) {
    conds.push(gte(c.employees, scale.min));
    if (Number.isFinite(scale.max)) conds.push(lte(c.employees, scale.max));
  }
  const age = COMPANY_AGES.find((x) => x.value === f.age);
  if (age) {
    const year = new Date().getFullYear();
    conds.push(lte(c.foundedYear, year - age.min));
    if (Number.isFinite(age.max)) conds.push(gte(c.foundedYear, year - age.max));
  }
  const q = f.q?.trim();
  if (q) {
    const like = `%${q}%`;
    conds.push(
      or(
        ilike(c.name, like),
        ilike(c.logoText, like),
        ilike(c.industry, like),
        sql`${c.products}::text ilike ${like}`,
        ilike(s.indProvinces.name, like),
        ilike(s.indCities.name, like),
      ),
    );
  }
  return and(...conds);
}

export async function listCompanies(f: CompanyFilter = {}) {
  const db = await getDb();
  const where = companyWhere(f);
  const c = s.indCompanies;
  const base = () =>
    db
      .select(companyCols)
      .from(c)
      .innerJoin(s.indProvinces, eq(s.indProvinces.id, c.provinceId))
      .leftJoin(s.indCities, eq(s.indCities.id, c.cityId))
      .where(where);
  const [rows, [{ n }]] = await Promise.all([
    base()
      .orderBy(...(f.leaderFirst ? [desc(c.provinceLeader)] : []), desc(c.recommended), asc(c.sort), asc(c.id))
      .limit(f.limit ?? 20)
      .offset(f.offset ?? 0),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(c)
      .innerJoin(s.indProvinces, eq(s.indProvinces.id, c.provinceId))
      .leftJoin(s.indCities, eq(s.indCities.id, c.cityId))
      .where(where),
  ]);
  return { rows, total: n };
}
export type CompanyRow = Awaited<ReturnType<typeof listCompanies>>["rows"][number];

export async function getCompany(id: number, opts: { userId?: number; countView?: boolean } = {}) {
  const db = await getDb();
  const [row] = await db
    .select(companyCols)
    .from(s.indCompanies)
    .innerJoin(s.indProvinces, eq(s.indProvinces.id, s.indCompanies.provinceId))
    .leftJoin(s.indCities, eq(s.indCities.id, s.indCompanies.cityId))
    .where(eq(s.indCompanies.id, id));
  if (!row || row.company.status !== "listed") return null;
  if (opts.countView) await db.update(s.indCompanies).set({ views: sql`${s.indCompanies.views} + 1` }).where(eq(s.indCompanies.id, id));
  const favorited = opts.userId ? await isFavorite(opts.userId, "company", id) : false;
  return { ...row, favorited };
}

/** 查看电话（需登录） */
export async function companyPhone(id: number) {
  const db = await getDb();
  const [co] = await db.select({ phone: s.indCompanies.contactPhone, name: s.indCompanies.contactName, status: s.indCompanies.status }).from(s.indCompanies).where(eq(s.indCompanies.id, id));
  assert(co && co.status === "listed", 404, "企业不存在");
  assert(co.phone, 404, "该企业暂未公开联系电话");
  return { phone: co.phone, contactName: co.name };
}

/* ───────────────────────── 搜索 / 热门产业 ───────────────────────── */

export async function searchAll(q: string) {
  const db = await getDb();
  const like = `%${q.trim()}%`;
  const [provinces, cities] = q.trim()
    ? await Promise.all([
        db
          .select()
          .from(s.indProvinces)
          .where(or(ilike(s.indProvinces.name, like), sql`${s.indProvinces.industries}::text ilike ${like}`))
          .orderBy(asc(s.indProvinces.sort))
          .limit(20),
        db
          .select({ city: s.indCities, provinceName: s.indProvinces.name })
          .from(s.indCities)
          .innerJoin(s.indProvinces, eq(s.indProvinces.id, s.indCities.provinceId))
          .where(or(ilike(s.indCities.name, like), sql`${s.indCities.industries}::text ilike ${like}`, ilike(s.indCities.leadIndustry, like), ilike(s.indCities.featureIndustry, like)))
          .orderBy(desc(s.indCities.coreStat))
          .limit(20),
      ])
    : [[], []];
  const industries = (await industryStats()).filter((i) => !q.trim() || i.name.includes(q.trim()) || i.desc.includes(q.trim()));
  return { provinces, cities, industries };
}

/** 热门产业：各行业的入驻企业数与优势省份 */
export async function industryStats() {
  const db = await getDb();
  const [counts, provinces] = await Promise.all([
    db
      .select({ industry: s.indCompanies.industry, n: sql<number>`count(*)::int` })
      .from(s.indCompanies)
      .where(eq(s.indCompanies.status, "listed"))
      .groupBy(s.indCompanies.industry),
    db.select({ name: s.indProvinces.name, industries: s.indProvinces.industries, stat: s.indProvinces.companyStat }).from(s.indProvinces).orderBy(desc(s.indProvinces.companyStat)),
  ]);
  return INDUSTRIES.map((i) => ({
    ...i,
    companies: counts.find((c) => c.industry === i.name)?.n ?? 0,
    provinces: provinces.filter((p) => p.industries.slice(0, 3).includes(i.name)).map((p) => p.name),
  })).sort((a, b) => b.companies - a.companies || b.provinces.length - a.provinces.length);
}

export async function platformStats() {
  const db = await getDb();
  const [[agg], companies, demands] = await Promise.all([
    db.select({ provinces: sql<number>`count(*)::int`, parks: sql<number>`coalesce(sum(${s.indProvinces.parkCount}),0)::int` }).from(s.indProvinces),
    db.$count(s.indCompanies, eq(s.indCompanies.status, "listed")),
    db.$count(s.indDemands),
  ]);
  return { ...agg, companies, demands };
}

/* ───────────────────────── 收藏 / 浏览历史 ───────────────────────── */

async function isFavorite(userId: number, type: TargetType, id: number) {
  const db = await getDb();
  const n = await db.$count(s.indFavorites, and(eq(s.indFavorites.userId, userId), eq(s.indFavorites.targetType, type), eq(s.indFavorites.targetId, id)));
  return n > 0;
}

async function assertTarget(type: TargetType, id: number) {
  const db = await getDb();
  const n = type === "company" ? await db.$count(s.indCompanies, eq(s.indCompanies.id, id)) : await db.$count(s.indCities, eq(s.indCities.id, id));
  assert(n > 0, 404, type === "company" ? "企业不存在" : "地区不存在");
}

export async function toggleFavorite(userId: number, type: TargetType, id: number) {
  await assertTarget(type, id);
  const db = await getDb();
  const where = and(eq(s.indFavorites.userId, userId), eq(s.indFavorites.targetType, type), eq(s.indFavorites.targetId, id));
  if (await isFavorite(userId, type, id)) {
    await db.delete(s.indFavorites).where(where);
    return { favorited: false };
  }
  await db.insert(s.indFavorites).values({ userId, targetType: type, targetId: id }).onConflictDoNothing();
  return { favorited: true };
}

export async function recordView(userId: number, type: TargetType, id: number) {
  const db = await getDb();
  await db
    .insert(s.indViews)
    .values({ userId, targetType: type, targetId: id, viewedAt: new Date() })
    .onConflictDoUpdate({ target: [s.indViews.userId, s.indViews.targetType, s.indViews.targetId], set: { viewedAt: new Date() } });
}

export type SavedTarget =
  | { type: "company"; at: Date; co: CompanyRow }
  | { type: "city"; at: Date; city: { city: typeof s.indCities.$inferSelect; provinceName: string } };

async function resolveTargets(items: { targetType: string; targetId: number; at: Date }[]): Promise<SavedTarget[]> {
  const db = await getDb();
  const coIds = items.filter((i) => i.targetType === "company").map((i) => i.targetId);
  const cityIds = items.filter((i) => i.targetType === "city").map((i) => i.targetId);
  const [cos, cities] = await Promise.all([
    coIds.length
      ? db
          .select(companyCols)
          .from(s.indCompanies)
          .innerJoin(s.indProvinces, eq(s.indProvinces.id, s.indCompanies.provinceId))
          .leftJoin(s.indCities, eq(s.indCities.id, s.indCompanies.cityId))
          .where(inArray(s.indCompanies.id, coIds))
      : Promise.resolve([]),
    cityIds.length
      ? db.select({ city: s.indCities, provinceName: s.indProvinces.name }).from(s.indCities).innerJoin(s.indProvinces, eq(s.indProvinces.id, s.indCities.provinceId)).where(inArray(s.indCities.id, cityIds))
      : Promise.resolve([]),
  ]);
  return items.flatMap((i): SavedTarget[] => {
    if (i.targetType === "company") {
      const co = cos.find((c) => c.company.id === i.targetId);
      return co && co.company.status === "listed" ? [{ type: "company" as const, at: i.at, co }] : [];
    }
    const city = cities.find((c) => c.city.id === i.targetId);
    return city ? [{ type: "city" as const, at: i.at, city }] : [];
  });
}

export async function listFavorites(userId: number) {
  const db = await getDb();
  const favs = await db
    .select({ targetType: s.indFavorites.targetType, targetId: s.indFavorites.targetId, at: s.indFavorites.createdAt })
    .from(s.indFavorites)
    .where(eq(s.indFavorites.userId, userId))
    .orderBy(desc(s.indFavorites.createdAt));
  return resolveTargets(favs);
}

export async function listHistory(userId: number, limit = 50) {
  const db = await getDb();
  const rows = await db
    .select({ targetType: s.indViews.targetType, targetId: s.indViews.targetId, at: s.indViews.viewedAt })
    .from(s.indViews)
    .where(eq(s.indViews.userId, userId))
    .orderBy(desc(s.indViews.viewedAt))
    .limit(limit);
  return resolveTargets(rows);
}

export async function clearHistory(userId: number) {
  const db = await getDb();
  await db.delete(s.indViews).where(eq(s.indViews.userId, userId));
  return { ok: true };
}

/* ───────────────────────── 供需发布 / 对接 ───────────────────────── */

export type DemandInput = {
  kind: DemandKind;
  description: string;
  provinceId?: number | null;
  cityId?: number | null;
  companyId?: number | null;
  companyName?: string | null;
  contactName: string;
};

export async function createDemand(user: SessionUser, input: DemandInput) {
  const db = await getDb();
  const description = input.description.trim();
  assert(description.length >= 5, 400, "请至少填写 5 个字的描述");
  assert(description.length <= DEMAND_DESC_MAX, 400, `描述不能超过 ${DEMAND_DESC_MAX} 字`);
  const contactName = input.contactName.trim();
  assert(contactName, 400, "请填写联系人姓名");

  let region: string | null = null;
  let provinceId = input.provinceId ?? null;
  const cityId = input.cityId ?? null;
  if (cityId) {
    const [c] = await db.select({ city: s.indCities, province: s.indProvinces }).from(s.indCities).innerJoin(s.indProvinces, eq(s.indProvinces.id, s.indCities.provinceId)).where(eq(s.indCities.id, cityId));
    assert(c, 400, "意向地区不存在");
    provinceId = c.province.id;
    region = `${c.province.name} / ${c.city.name}`;
  } else if (provinceId) {
    const [p] = await db.select().from(s.indProvinces).where(eq(s.indProvinces.id, provinceId));
    assert(p, 400, "意向地区不存在");
    region = p.name;
  }

  let companyName = input.companyName?.trim() || null;
  const companyId = input.companyId ?? null;
  if (companyId) {
    const [co] = await db.select({ name: s.indCompanies.name }).from(s.indCompanies).where(eq(s.indCompanies.id, companyId));
    assert(co, 400, "意向企业不存在");
    companyName = co.name;
  }

  const [row] = await db
    .insert(s.indDemands)
    .values({
      no: newOrderNo("DJ"),
      userId: user.id,
      kind: input.kind,
      description,
      provinceId,
      cityId,
      region,
      companyId,
      companyName,
      contactName,
      contactPhone: user.phone,
    })
    .returning();
  return row;
}

export async function listMyDemands(userId: number) {
  const db = await getDb();
  return db.select().from(s.indDemands).where(eq(s.indDemands.userId, userId)).orderBy(desc(s.indDemands.createdAt));
}

export async function getMyDemand(userId: number, id: number) {
  const db = await getDb();
  const [row] = await db.select().from(s.indDemands).where(and(eq(s.indDemands.id, id), eq(s.indDemands.userId, userId)));
  return row ?? null;
}

/* ───────────────────────── 管理后台 ───────────────────────── */

export async function adminDemands(f: { kind?: string; status?: string; q?: string }) {
  const db = await getDb();
  const d = s.indDemands;
  const conds: (SQL | undefined)[] = [];
  if (f.kind) conds.push(eq(d.kind, f.kind));
  if (f.status) conds.push(eq(d.status, f.status));
  if (f.q?.trim()) {
    const like = `%${f.q.trim()}%`;
    conds.push(or(ilike(d.description, like), ilike(d.no, like), ilike(d.contactName, like), ilike(d.contactPhone, like), ilike(d.companyName, like)));
  }
  return db.select().from(d).where(and(...conds)).orderBy(desc(d.createdAt)).limit(200);
}

export async function handleDemand(adminId: number, id: number, status: DemandStatus, note?: string) {
  const db = await getDb();
  const [row] = await db
    .update(s.indDemands)
    .set({ status, adminNote: note?.trim() || null, handledAt: new Date() })
    .where(eq(s.indDemands.id, id))
    .returning();
  assert(row, 404, "记录不存在");
  await db.insert(s.auditLogs).values({ operatorId: adminId, action: `demand.${status}`, target: row.no, detail: note });
  return row;
}

export async function adminCompanies(q?: string) {
  const db = await getDb();
  const like = `%${q?.trim() ?? ""}%`;
  return db
    .select(companyCols)
    .from(s.indCompanies)
    .innerJoin(s.indProvinces, eq(s.indProvinces.id, s.indCompanies.provinceId))
    .leftJoin(s.indCities, eq(s.indCities.id, s.indCompanies.cityId))
    .where(q?.trim() ? or(ilike(s.indCompanies.name, like), ilike(s.indCompanies.industry, like)) : undefined)
    .orderBy(asc(s.indCompanies.sort), asc(s.indCompanies.id));
}

export async function updateCompanyFlags(adminId: number, id: number, patch: { recommended?: boolean; provinceLeader?: boolean; status?: "listed" | "hidden" }) {
  const db = await getDb();
  const [row] = await db.update(s.indCompanies).set(patch).where(eq(s.indCompanies.id, id)).returning();
  assert(row, 404, "企业不存在");
  await db.insert(s.auditLogs).values({ operatorId: adminId, action: "company.update", target: row.name, detail: JSON.stringify(patch) });
  return row;
}
