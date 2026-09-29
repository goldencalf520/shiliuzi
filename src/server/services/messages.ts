import "server-only";
import { and, desc, eq, isNull, sql, inArray } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import type { MessageCategory } from "@/shared/constants";

export async function notify(userId: number, category: MessageCategory, title: string, content: string, link?: string) {
  const db = await getDb();
  await db.insert(s.messages).values({ userId, category, title, content, link });
}

export async function notifyMany(userIds: number[], category: MessageCategory, title: string, content: string, link?: string) {
  if (!userIds.length) return 0;
  const db = await getDb();
  const unique = [...new Set(userIds)];
  await db.insert(s.messages).values(unique.map((userId) => ({ userId, category, title, content, link })));
  return unique.length;
}

export async function listMessages(userId: number, category?: string, limit = 50) {
  const db = await getDb();
  const where = category ? and(eq(s.messages.userId, userId), eq(s.messages.category, category)) : eq(s.messages.userId, userId);
  return db.select().from(s.messages).where(where).orderBy(desc(s.messages.pinned), desc(s.messages.createdAt)).limit(limit);
}

export async function unreadByCategory(userId: number) {
  const db = await getDb();
  const rows = await db
    .select({ category: s.messages.category, n: sql<number>`count(*)::int` })
    .from(s.messages)
    .where(and(eq(s.messages.userId, userId), isNull(s.messages.readAt)))
    .groupBy(s.messages.category);
  const map: Record<string, number> = {};
  let total = 0;
  for (const r of rows) {
    map[r.category] = r.n;
    total += r.n;
  }
  return { byCategory: map, total };
}

export async function markRead(userId: number, ids?: number[]) {
  const db = await getDb();
  const base = and(eq(s.messages.userId, userId), isNull(s.messages.readAt));
  await db
    .update(s.messages)
    .set({ readAt: new Date() })
    .where(ids?.length ? and(base, inArray(s.messages.id, ids)) : base);
}
