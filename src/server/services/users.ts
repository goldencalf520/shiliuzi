import "server-only";
import { and, asc, desc, eq, isNull, gt, ne, sql, count } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { ApiError, assert } from "../errors";
import { hashIdNo } from "../ids";
import { isValidIdNo, maskIdNo, normalizeIdNo, parseBirth, parseGender } from "@/shared/idcard";
import { notify } from "./messages";

export const demoSmsCode = () => process.env.DEMO_SMS_CODE || "000000";

export function checkSmsCode(phone: string, code: string) {
  assert(/^1\d{10}$/.test(phone), 400, "请输入正确的手机号");
  // No SMS provider wired yet: accept the configured demo code.
  assert(code === demoSmsCode(), 400, "验证码错误");
}

/** Phone + SMS code login; creates the account on first login. */
export async function loginWithPhone(phone: string, code: string) {
  checkSmsCode(phone, code);
  const db = await getDb();
  let [user] = await db.select().from(s.users).where(eq(s.users.phone, phone));
  if (!user) {
    [user] = await db
      .insert(s.users)
      .values({ phone, nickname: `石榴籽${phone.slice(-4)}`, points: 100 })
      .returning();
    await notify(user.id, "system", "欢迎加入石榴籽", "新人专享 100 积分已到账，快去发现精彩赛事吧！", "/events");
  }
  if (user.bannedAt) throw new ApiError(403, "账号已被停用，请联系平台客服");
  return user;
}

/** Find the user bound to a WeChat openid */
export async function userByOpenid(openid: string) {
  const db = await getDb();
  const [u] = await db.select().from(s.users).where(eq(s.users.wxOpenid, openid));
  if (u?.bannedAt) throw new ApiError(403, "账号已被停用，请联系平台客服");
  return u ?? null;
}

/** Bind an openid to an account (moving it off any previous account) */
export async function bindOpenid(userId: number, openid: string) {
  const db = await getDb();
  await db.update(s.users).set({ wxOpenid: null }).where(and(eq(s.users.wxOpenid, openid), ne(s.users.id, userId)));
  await db.update(s.users).set({ wxOpenid: openid }).where(eq(s.users.id, userId));
}

/** Phone verified by WeChat (getPhoneNumber) → existing or new account */
export async function loginWithVerifiedPhone(phone: string) {
  const db = await getDb();
  let [user] = await db.select().from(s.users).where(eq(s.users.phone, phone));
  if (!user) {
    [user] = await db.insert(s.users).values({ phone, nickname: `石榴籽${phone.slice(-4)}`, points: 100 }).returning();
    await notify(user.id, "system", "欢迎加入石榴籽", "新人专享 100 积分已到账，快去发现精彩赛事吧！", "/events");
  }
  if (user.bannedAt) throw new ApiError(403, "账号已被停用，请联系平台客服");
  return user;
}

export async function updateProfile(userId: number, data: { nickname?: string; city?: string; bio?: string; avatar?: string }) {
  const db = await getDb();
  const patch: Partial<typeof s.users.$inferInsert> = {};
  if (data.nickname !== undefined) {
    assert(data.nickname.trim().length >= 1 && data.nickname.length <= 20, 400, "昵称长度 1-20 个字");
    patch.nickname = data.nickname.trim();
  }
  if (data.city !== undefined) patch.city = data.city;
  if (data.bio !== undefined) patch.bio = data.bio.slice(0, 60);
  if (data.avatar !== undefined) patch.avatar = data.avatar;
  const [u] = await db.update(s.users).set(patch).where(eq(s.users.id, userId)).returning();
  return u;
}

/** 实名认证 (demo provider: validates ID checksum; face check simulated). Creates the "本人" participant. */
export async function verifyRealName(userId: number, input: { name: string; idNo: string; face: boolean }) {
  const db = await getDb();
  const name = input.name.trim();
  const idNo = normalizeIdNo(input.idNo);
  assert(/^[一-龥·]{2,20}$/.test(name), 400, "请输入真实中文姓名");
  assert(isValidIdNo(idNo), 400, "身份证号格式不正确");
  const [me] = await db.select().from(s.users).where(eq(s.users.id, userId));
  assert(me, 404, "用户不存在");
  assert(!me.realName, 400, "您已完成实名认证");
  const hash = hashIdNo(idNo);
  const [taken] = await db
    .select({ id: s.users.id })
    .from(s.users)
    .where(and(eq(s.users.idNoHash, hash), ne(s.users.id, userId)));
  assert(!taken, 400, "该身份证已被其他账号认证");

  const [user] = await db
    .update(s.users)
    .set({ realName: name, idNoMasked: maskIdNo(idNo), idNoHash: hash, faceVerified: input.face, realNameAt: new Date() })
    .where(eq(s.users.id, userId))
    .returning();

  // auto-create / upgrade the "本人" participant
  const [existing] = await db
    .select()
    .from(s.participants)
    .where(and(eq(s.participants.userId, userId), eq(s.participants.idNoHash, hash)));
  if (existing) {
    await db.update(s.participants).set({ relation: "self", verifyStatus: "verified" }).where(eq(s.participants.id, existing.id));
  } else {
    const hasDefault = await db.$count(s.participants, and(eq(s.participants.userId, userId), eq(s.participants.isDefault, true)));
    await db.insert(s.participants).values({
      userId,
      name,
      idNoMasked: maskIdNo(idNo),
      idNoHash: hash,
      birthDate: parseBirth(idNo)!,
      gender: parseGender(idNo),
      phone: user.phone,
      relation: "self",
      isDefault: hasDefault === 0,
      verifyStatus: "verified",
    });
  }
  return user;
}

/* ───────── participants (报名人) ───────── */

export const MAX_PARTICIPANTS = 10;

export async function listParticipants(userId: number) {
  const db = await getDb();
  return db
    .select()
    .from(s.participants)
    .where(eq(s.participants.userId, userId))
    .orderBy(desc(s.participants.isDefault), asc(s.participants.id));
}

export async function addParticipant(
  userId: number,
  input: { name: string; idNo: string; phone: string; code: string; relation: "family" | "friend" },
) {
  const db = await getDb();
  checkSmsCode(input.phone, input.code);
  const name = input.name.trim();
  const idNo = normalizeIdNo(input.idNo);
  assert(/^[一-龥·]{2,20}$/.test(name), 400, "请输入真实中文姓名");
  assert(isValidIdNo(idNo), 400, "身份证号格式不正确");
  const n = await db.$count(s.participants, eq(s.participants.userId, userId));
  assert(n < MAX_PARTICIPANTS, 400, `最多可添加 ${MAX_PARTICIPANTS} 位报名人`);
  const hash = hashIdNo(idNo);
  const [dup] = await db
    .select({ id: s.participants.id })
    .from(s.participants)
    .where(and(eq(s.participants.userId, userId), eq(s.participants.idNoHash, hash)));
  assert(!dup, 400, "该报名人已存在");
  const [p] = await db
    .insert(s.participants)
    .values({
      userId,
      name,
      idNoMasked: maskIdNo(idNo),
      idNoHash: hash,
      birthDate: parseBirth(idNo)!,
      gender: parseGender(idNo),
      phone: input.phone,
      relation: input.relation,
      isDefault: n === 0,
      // Demo provider: checksum-valid IDs are verified instantly
      verifyStatus: "verified",
    })
    .returning();
  return p;
}

export async function updateParticipant(userId: number, id: number, input: { phone?: string; relation?: string }) {
  const db = await getDb();
  const [p] = await db.select().from(s.participants).where(and(eq(s.participants.id, id), eq(s.participants.userId, userId)));
  assert(p, 404, "报名人不存在");
  const patch: Partial<typeof s.participants.$inferInsert> = {};
  if (input.phone) {
    assert(/^1\d{10}$/.test(input.phone), 400, "手机号格式不正确");
    patch.phone = input.phone;
  }
  if (input.relation && p.relation !== "self") patch.relation = input.relation;
  const [u] = await db.update(s.participants).set(patch).where(eq(s.participants.id, id)).returning();
  return u;
}

export async function setDefaultParticipant(userId: number, id: number) {
  const db = await getDb();
  const [p] = await db.select().from(s.participants).where(and(eq(s.participants.id, id), eq(s.participants.userId, userId)));
  assert(p, 404, "报名人不存在");
  assert(p.verifyStatus === "verified", 400, "仅已核验的报名人可设为默认");
  await db.update(s.participants).set({ isDefault: false }).where(eq(s.participants.userId, userId));
  await db.update(s.participants).set({ isDefault: true }).where(eq(s.participants.id, id));
}

export async function deleteParticipant(userId: number, id: number) {
  const db = await getDb();
  const [p] = await db.select().from(s.participants).where(and(eq(s.participants.id, id), eq(s.participants.userId, userId)));
  assert(p, 404, "报名人不存在");
  assert(p.relation !== "self", 400, "本人报名人不可删除");
  await db.delete(s.participants).where(eq(s.participants.id, id));
}

/* ───────── addresses ───────── */

export async function listAddresses(userId: number) {
  const db = await getDb();
  return db.select().from(s.addresses).where(eq(s.addresses.userId, userId)).orderBy(desc(s.addresses.isDefault), desc(s.addresses.id));
}

export async function saveAddress(
  userId: number,
  input: { id?: number; name: string; phone: string; region: string; detail: string; isDefault?: boolean },
) {
  const db = await getDb();
  assert(input.name.trim(), 400, "请填写收货人");
  assert(/^1\d{10}$/.test(input.phone), 400, "手机号格式不正确");
  assert(input.region.trim() && input.detail.trim(), 400, "请填写完整地址");
  const count = await db.$count(s.addresses, eq(s.addresses.userId, userId));
  const makeDefault = input.isDefault || count === 0;
  if (makeDefault) await db.update(s.addresses).set({ isDefault: false }).where(eq(s.addresses.userId, userId));
  const values = { name: input.name.trim(), phone: input.phone, region: input.region.trim(), detail: input.detail.trim() };
  if (input.id) {
    const [a] = await db
      .update(s.addresses)
      .set({ ...values, ...(makeDefault ? { isDefault: true } : {}) })
      .where(and(eq(s.addresses.id, input.id), eq(s.addresses.userId, userId)))
      .returning();
    assert(a, 404, "地址不存在");
    return a;
  }
  const [a] = await db.insert(s.addresses).values({ ...values, userId, isDefault: makeDefault }).returning();
  return a;
}

export async function deleteAddress(userId: number, id: number) {
  const db = await getDb();
  await db.delete(s.addresses).where(and(eq(s.addresses.id, id), eq(s.addresses.userId, userId)));
}

/* ───────── coupons ───────── */

export async function listCoupons(userId: number, opts: { usable?: boolean; scope?: "event" | "mall" } = {}) {
  const db = await getDb();
  const rows = await db.select().from(s.coupons).where(eq(s.coupons.userId, userId)).orderBy(asc(s.coupons.expireAt));
  const now = Date.now();
  return rows
    .map((c) => ({ ...c, state: c.usedAt ? "used" : c.expireAt.getTime() < now ? "expired" : "available" }))
    .filter((c) => (opts.usable ? c.state === "available" : true))
    .filter((c) => (opts.scope ? c.scope === "all" || c.scope === opts.scope : true));
}

/* ───────── "我的" page summary ───────── */

export async function mySummary(userId: number) {
  const db = await getDb();
  const [coupons, stubs, eventFavs, postFavs, unread] = await Promise.all([
    db.$count(s.coupons, and(eq(s.coupons.userId, userId), isNull(s.coupons.usedAt), gt(s.coupons.expireAt, new Date()))),
    db.$count(s.tickets, and(eq(s.tickets.userId, userId), eq(s.tickets.kind, "event"), ne(s.tickets.status, "refunded"))),
    db.$count(s.eventFavorites, eq(s.eventFavorites.userId, userId)),
    db.$count(s.postFavorites, eq(s.postFavorites.userId, userId)),
    db.$count(s.messages, and(eq(s.messages.userId, userId), isNull(s.messages.readAt))),
  ]);
  const orgs = await db
    .select({ type: s.organizations.type, status: s.organizations.status, name: s.organizations.name })
    .from(s.organizations)
    .where(eq(s.organizations.ownerId, userId));
  return { coupons, stubs, favorites: eventFavs + postFavs, unread, orgs };
}

export async function stubCount(userId: number) {
  const db = await getDb();
  const [r] = await db
    .select({ n: count() })
    .from(s.tickets)
    .where(and(eq(s.tickets.userId, userId), eq(s.tickets.kind, "event"), sql`${s.tickets.status} <> 'refunded'`));
  return r?.n ?? 0;
}
