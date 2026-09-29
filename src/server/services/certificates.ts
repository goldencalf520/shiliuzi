import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema as s } from "../db";

export async function listMyCertificates(userId: number) {
  const db = await getDb();
  return db
    .select({ cert: s.certificates, event: { id: s.events.id, title: s.events.title, cover: s.events.cover, city: s.events.city, venue: s.events.venue } })
    .from(s.certificates)
    .innerJoin(s.events, eq(s.events.id, s.certificates.eventId))
    .where(eq(s.certificates.userId, userId))
    .orderBy(desc(s.certificates.createdAt));
}

export async function getCertificate(id: number, userId: number) {
  const db = await getDb();
  const [row] = await db
    .select({ cert: s.certificates, event: s.events })
    .from(s.certificates)
    .innerJoin(s.events, eq(s.events.id, s.certificates.eventId))
    .where(and(eq(s.certificates.id, id), eq(s.certificates.userId, userId)));
  return row ?? null;
}
