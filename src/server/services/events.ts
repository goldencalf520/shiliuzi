import "server-only";
import { and, asc, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import type { Event, TicketType } from "../db/schema";
import { assert } from "../errors";
import { eventPhase, isPurchasable } from "@/shared/event";
import type { EventPhase } from "@/shared/constants";

export type EventCard = Pick<
  Event,
  "id" | "title" | "subtitle" | "cover" | "city" | "district" | "venue" | "startAt" | "endAt" | "sport" | "mode" | "tags" | "featured" | "status" | "regEndAt"
> & { phase: EventPhase; minPrice: number | null; sold: number; stockLeft: number };

export function toCard(ev: Event, types: TicketType[]): EventCard {
  const enabled = types.filter((t) => t.enabled);
  const prices = enabled.map((t) => t.price);
  return {
    id: ev.id,
    title: ev.title,
    subtitle: ev.subtitle,
    cover: ev.cover,
    city: ev.city,
    district: ev.district,
    venue: ev.venue,
    startAt: ev.startAt,
    endAt: ev.endAt,
    regEndAt: ev.regEndAt,
    sport: ev.sport,
    mode: ev.mode,
    tags: ev.tags,
    featured: ev.featured,
    status: ev.status,
    phase: eventPhase(ev, enabled),
    minPrice: prices.length ? Math.min(...prices) : null,
    sold: enabled.reduce((a, t) => a + t.sold, 0),
    stockLeft: enabled.reduce((a, t) => a + Math.max(0, t.stock), 0),
  };
}

export async function typesByEvent(eventIds: number[]) {
  const map = new Map<number, TicketType[]>();
  if (!eventIds.length) return map;
  const db = await getDb();
  const rows = await db.select().from(s.ticketTypes).where(inArray(s.ticketTypes.eventId, eventIds)).orderBy(asc(s.ticketTypes.sort));
  for (const r of rows) {
    const list = map.get(r.eventId) ?? [];
    list.push(r);
    map.set(r.eventId, list);
  }
  return map;
}

export interface EventFilter {
  q?: string;
  city?: string;
  sport?: string;
  mode?: "watch" | "compete";
  phase?: "open" | "upcoming" | "ended" | "soldout";
  price?: "free" | "0-50" | "50-100" | "100-200" | "200+";
  age?: "kids" | "teen" | "adult";
  time?: "week" | "month" | "later";
  featured?: boolean;
  sort?: "hot" | "time" | "price";
  limit?: number;
}

export async function listEvents(f: EventFilter = {}): Promise<EventCard[]> {
  const db = await getDb();
  const conds = [eq(s.events.status, "published")];
  if (f.q) {
    const q = `%${f.q}%`;
    conds.push(or(ilike(s.events.title, q), ilike(s.events.city, q), ilike(s.events.venue, q), sql`${s.events.tags}::text ilike ${q}`)!);
  }
  if (f.city) conds.push(eq(s.events.city, f.city));
  if (f.sport) conds.push(eq(s.events.sport, f.sport));
  if (f.mode === "watch") conds.push(inArray(s.events.mode, ["watch", "mixed"]));
  if (f.mode === "compete") conds.push(inArray(s.events.mode, ["compete", "mixed"]));
  if (f.featured) conds.push(eq(s.events.featured, true));
  const rows = await db.select().from(s.events).where(and(...conds)).orderBy(asc(s.events.startAt));
  const tmap = await typesByEvent(rows.map((r) => r.id));
  let cards = rows.map((r) => ({ card: toCard(r, tmap.get(r.id) ?? []), types: tmap.get(r.id) ?? [], views: r.views }));

  const now = Date.now();
  if (f.phase) {
    cards = cards.filter(({ card }) => {
      if (f.phase === "open") return isPurchasable(card.phase);
      if (f.phase === "upcoming") return card.phase === "upcoming" || card.phase === "waiting";
      if (f.phase === "ended") return card.phase === "ended";
      return card.phase === "soldout";
    });
  }
  if (f.price) {
    const [lo, hi] =
      f.price === "free" ? [0, 0] : f.price === "0-50" ? [1, 5000] : f.price === "50-100" ? [5000, 10000] : f.price === "100-200" ? [10000, 20000] : [20000, Infinity];
    cards = cards.filter(({ card }) => card.minPrice !== null && card.minPrice >= lo && card.minPrice <= hi);
  }
  if (f.age) {
    const [lo, hi] = f.age === "kids" ? [0, 12] : f.age === "teen" ? [13, 17] : [18, 200];
    cards = cards.filter(({ types }) =>
      types.some((t) => (t.minAge ?? 0) <= hi && (t.maxAge ?? 200) >= lo),
    );
  }
  if (f.time) {
    const week = now + 7 * 86400000;
    const month = now + 30 * 86400000;
    cards = cards.filter(({ card }) => {
      const st = card.startAt ? card.startAt.getTime() : 0;
      if (f.time === "week") return st >= now && st <= week;
      if (f.time === "month") return st >= now && st <= month;
      return st > month;
    });
  }
  // Ended events sink to the bottom
  const rank = (p: EventPhase) => (isPurchasable(p) ? 0 : p === "upcoming" || p === "waiting" || p === "ongoing" ? 1 : p === "soldout" ? 2 : 3);
  cards.sort((a, b) => {
    const r = rank(a.card.phase) - rank(b.card.phase);
    if (r) return r;
    if (f.sort === "price") return (a.card.minPrice ?? 0) - (b.card.minPrice ?? 0);
    if (f.sort === "hot") return b.card.sold + b.views / 10 - (a.card.sold + a.views / 10);
    return (a.card.startAt?.getTime() ?? 0) - (b.card.startAt?.getTime() ?? 0);
  });
  const out = cards.map((c) => c.card);
  return f.limit ? out.slice(0, f.limit) : out;
}

export async function getEventDetail(id: number, userId?: number | null, opts: { countView?: boolean } = {}) {
  const db = await getDb();
  const [ev] = await db.select().from(s.events).where(eq(s.events.id, id));
  if (!ev) return null;
  const types = await db.select().from(s.ticketTypes).where(eq(s.ticketTypes.eventId, id)).orderBy(asc(s.ticketTypes.sort));
  const [org] = await db
    .select({ id: s.organizations.id, name: s.organizations.name, verified: s.organizations.verified, contactPhone: s.organizations.contactPhone, address: s.organizations.address })
    .from(s.organizations)
    .where(eq(s.organizations.id, ev.orgId));
  const linked = await db
    .select({ product: s.products, link: s.eventProducts })
    .from(s.eventProducts)
    .innerJoin(s.products, eq(s.products.id, s.eventProducts.productId))
    .where(and(eq(s.eventProducts.eventId, id), eq(s.eventProducts.enabled, true), eq(s.products.status, "on")))
    .orderBy(asc(s.eventProducts.sort));
  let favorited = false;
  if (userId) {
    favorited = (await db.$count(s.eventFavorites, and(eq(s.eventFavorites.userId, userId), eq(s.eventFavorites.eventId, id)))) > 0;
  }
  if (opts.countView) await db.update(s.events).set({ views: sql`${s.events.views} + 1` }).where(eq(s.events.id, id));
  const enabled = types.filter((t) => t.enabled);
  return {
    event: ev,
    types: enabled,
    allTypes: types,
    org: org ?? null,
    products: linked.map((l) => l.product),
    favorited,
    phase: eventPhase(ev, enabled),
    card: toCard(ev, types),
  };
}

export type EventDetail = NonNullable<Awaited<ReturnType<typeof getEventDetail>>>;

export async function toggleEventFavorite(userId: number, eventId: number) {
  const db = await getDb();
  const [ev] = await db.select({ id: s.events.id }).from(s.events).where(eq(s.events.id, eventId));
  assert(ev, 404, "赛事不存在");
  const where = and(eq(s.eventFavorites.userId, userId), eq(s.eventFavorites.eventId, eventId));
  const exists = (await db.$count(s.eventFavorites, where)) > 0;
  if (exists) await db.delete(s.eventFavorites).where(where);
  else await db.insert(s.eventFavorites).values({ userId, eventId });
  return { favorited: !exists };
}

export async function listFavoriteEvents(userId: number) {
  const db = await getDb();
  const rows = await db
    .select({ ev: s.events })
    .from(s.eventFavorites)
    .innerJoin(s.events, eq(s.events.id, s.eventFavorites.eventId))
    .where(eq(s.eventFavorites.userId, userId))
    .orderBy(desc(s.eventFavorites.createdAt));
  const tmap = await typesByEvent(rows.map((r) => r.ev.id));
  return rows.map((r) => toCard(r.ev, tmap.get(r.ev.id) ?? []));
}

export async function listBanners(position: "home" | "mall") {
  const db = await getDb();
  return db
    .select()
    .from(s.banners)
    .where(and(eq(s.banners.position, position), eq(s.banners.enabled, true)))
    .orderBy(asc(s.banners.sort));
}

export async function listEventTags() {
  const db = await getDb();
  return db.select().from(s.eventTags).where(eq(s.eventTags.enabled, true)).orderBy(asc(s.eventTags.sort));
}
