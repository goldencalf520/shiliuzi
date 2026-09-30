import "server-only";
import { cache } from "react";
import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { SignJWT, jwtVerify } from "jose";
import { and, eq } from "drizzle-orm";
import { getDb, schema } from "./db";
import { appSecret } from "./secret";
import { ApiError } from "./errors";

export const SESSION_COOKIE = "slz_token";
const TOKEN_TTL_DAYS = 30;

function secretKey(): Uint8Array {
  return new TextEncoder().encode(appSecret());
}

export async function signToken(userId: number): Promise<string> {
  return new SignJWT({ uid: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${TOKEN_TTL_DAYS}d`)
    .sign(secretKey());
}

export async function verifyToken(token: string): Promise<number | null> {
  try {
    const { payload } = await jwtVerify(token, secretKey());
    return typeof payload.uid === "number" ? payload.uid : null;
  } catch {
    return null;
  }
}

/** Short-lived ticket carrying a WeChat openid until the user binds a phone number */
export async function signWxTicket(openid: string): Promise<string> {
  return new SignJWT({ openid, typ: "wxbind" }).setProtectedHeader({ alg: "HS256" }).setIssuedAt().setExpirationTime("15m").sign(secretKey());
}

export async function verifyWxTicket(ticket: string): Promise<string> {
  try {
    const { payload } = await jwtVerify(ticket, secretKey());
    if (payload.typ === "wxbind" && typeof payload.openid === "string") return payload.openid;
  } catch {
    /* fallthrough */
  }
  throw new ApiError(400, "微信登录凭证已失效，请重新登录");
}

export async function setSessionCookie(token: string) {
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: TOKEN_TTL_DAYS * 86400,
  });
}

export async function clearSessionCookie() {
  (await cookies()).delete(SESSION_COOKIE);
}

/** Current user (cookie for web, `Authorization: Bearer` for the mini program). Cached per request. */
export const getCurrentUser = cache(async () => {
  let token = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!token) {
    const auth = (await headers()).get("authorization");
    if (auth?.startsWith("Bearer ")) token = auth.slice(7);
  }
  if (!token) return null;
  const uid = await verifyToken(token);
  if (!uid) return null;
  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, uid));
  if (!user || user.bannedAt) return null;
  return user;
});

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;

/* ── API guards (throw ApiError) ── */

export async function requireUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) throw new ApiError(401, "请先登录");
  return user;
}

export async function requireAdmin(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "admin") throw new ApiError(403, "需要平台管理员权限");
  return user;
}

export const getApprovedOrg = cache(async (userId: number, type: "merchant" | "organizer") => {
  const db = await getDb();
  const [org] = await db
    .select()
    .from(schema.organizations)
    .where(
      and(
        eq(schema.organizations.ownerId, userId),
        eq(schema.organizations.type, type),
        eq(schema.organizations.status, "approved"),
      ),
    );
  return org ?? null;
});

export async function requireOrg(type: "merchant" | "organizer") {
  const user = await requireUser();
  const org = await getApprovedOrg(user.id, type);
  if (!org) throw new ApiError(403, type === "merchant" ? "您还不是入驻商家" : "您还不是认证赛事方");
  return { user, org };
}

/* ── Page guards (redirect) ── */

export async function pageUser(next: string): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=${encodeURIComponent(next)}`);
  return user;
}

export async function pageOrg(type: "merchant" | "organizer", next: string) {
  const user = await pageUser(next);
  const org = await getApprovedOrg(user.id, type);
  if (!org) redirect(`/join?type=${type}`);
  return { user, org };
}

export async function pageAdmin(next: string) {
  const user = await pageUser(next);
  if (user.role !== "admin") redirect("/forbidden");
  return user;
}
