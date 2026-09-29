import "server-only";
import { and, desc, eq, inArray, sql } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { assert } from "../errors";
import { notify } from "./messages";

export type FeedTab = "recommend" | "city" | "event" | "buddy" | "follow";

const authorCols = { id: s.users.id, nickname: s.users.nickname, avatar: s.users.avatar, level: s.users.level, city: s.users.city };

export async function listPosts(opts: { tab?: FeedTab; userId?: number | null; city?: string; topic?: string; authorId?: number; eventId?: number; limit?: number; includeHidden?: boolean }) {
  const db = await getDb();
  const conds = [];
  if (!opts.includeHidden) conds.push(eq(s.posts.status, "normal"));
  if (opts.tab === "buddy") conds.push(eq(s.posts.kind, "buddy"));
  else if (opts.tab && opts.tab !== "recommend") conds.push(eq(s.posts.kind, "post"));
  if (opts.tab === "city" && opts.city) conds.push(eq(s.posts.city, opts.city));
  if (opts.tab === "event") conds.push(sql`${s.posts.eventId} is not null`);
  if (opts.topic) conds.push(sql`${s.posts.topics} @> ${JSON.stringify([opts.topic])}::jsonb`);
  if (opts.authorId) conds.push(eq(s.posts.userId, opts.authorId));
  if (opts.eventId) conds.push(eq(s.posts.eventId, opts.eventId));
  if (opts.tab === "follow") {
    if (!opts.userId) return [];
    const f = await db.select({ id: s.follows.followeeId }).from(s.follows).where(eq(s.follows.followerId, opts.userId));
    if (!f.length) return [];
    conds.push(inArray(s.posts.userId, f.map((x) => x.id)));
  }
  const order =
    opts.tab === "recommend" || !opts.tab
      ? [desc(s.posts.pinned), desc(sql`${s.posts.likes} + ${s.posts.comments} * 3 - extract(epoch from now() - ${s.posts.createdAt}) / 3600`)]
      : [desc(s.posts.pinned), desc(s.posts.createdAt)];
  const rows = await db
    .select({ post: s.posts, author: authorCols })
    .from(s.posts)
    .innerJoin(s.users, eq(s.users.id, s.posts.userId))
    .where(conds.length ? and(...conds) : undefined)
    .orderBy(...order)
    .limit(opts.limit ?? 40);
  const liked = new Set<number>();
  if (opts.userId && rows.length) {
    const l = await db
      .select({ id: s.postLikes.postId })
      .from(s.postLikes)
      .where(and(eq(s.postLikes.userId, opts.userId), inArray(s.postLikes.postId, rows.map((r) => r.post.id))));
    l.forEach((x) => liked.add(x.id));
  }
  return rows.map((r) => ({ ...r, liked: liked.has(r.post.id) }));
}

export type FeedItem = Awaited<ReturnType<typeof listPosts>>[number];

export async function getPost(id: number, userId?: number | null) {
  const db = await getDb();
  const [row] = await db.select({ post: s.posts, author: authorCols }).from(s.posts).innerJoin(s.users, eq(s.users.id, s.posts.userId)).where(eq(s.posts.id, id));
  if (!row || row.post.status !== "normal") return null;
  await db.update(s.posts).set({ views: sql`${s.posts.views} + 1` }).where(eq(s.posts.id, id));
  const comments = await db
    .select({ comment: s.comments, author: authorCols })
    .from(s.comments)
    .innerJoin(s.users, eq(s.users.id, s.comments.userId))
    .where(and(eq(s.comments.postId, id), eq(s.comments.status, "normal")))
    .orderBy(desc(s.comments.likes), desc(s.comments.createdAt));
  let liked = false;
  let favorited = false;
  let following = false;
  if (userId) {
    liked = (await db.$count(s.postLikes, and(eq(s.postLikes.userId, userId), eq(s.postLikes.postId, id)))) > 0;
    favorited = (await db.$count(s.postFavorites, and(eq(s.postFavorites.userId, userId), eq(s.postFavorites.postId, id)))) > 0;
    following = (await db.$count(s.follows, and(eq(s.follows.followerId, userId), eq(s.follows.followeeId, row.author.id)))) > 0;
  }
  const [ev] = row.post.eventId ? await db.select({ id: s.events.id, title: s.events.title, cover: s.events.cover }).from(s.events).where(eq(s.events.id, row.post.eventId)) : [null];
  return { ...row, comments, liked, favorited, following, event: ev ?? null };
}

export async function toggleLike(userId: number, postId: number) {
  const db = await getDb();
  const where = and(eq(s.postLikes.userId, userId), eq(s.postLikes.postId, postId));
  const exists = (await db.$count(s.postLikes, where)) > 0;
  if (exists) {
    await db.delete(s.postLikes).where(where);
    await db.update(s.posts).set({ likes: sql`greatest(${s.posts.likes} - 1, 0)` }).where(eq(s.posts.id, postId));
  } else {
    await db.insert(s.postLikes).values({ userId, postId });
    const [p] = await db.update(s.posts).set({ likes: sql`${s.posts.likes} + 1` }).where(eq(s.posts.id, postId)).returning();
    assert(p, 404, "内容不存在");
  }
  const [p] = await db.select({ likes: s.posts.likes }).from(s.posts).where(eq(s.posts.id, postId));
  return { liked: !exists, likes: p?.likes ?? 0 };
}

export async function toggleFavorite(userId: number, postId: number) {
  const db = await getDb();
  const where = and(eq(s.postFavorites.userId, userId), eq(s.postFavorites.postId, postId));
  const exists = (await db.$count(s.postFavorites, where)) > 0;
  if (exists) {
    await db.delete(s.postFavorites).where(where);
    await db.update(s.posts).set({ favorites: sql`greatest(${s.posts.favorites} - 1, 0)` }).where(eq(s.posts.id, postId));
  } else {
    await db.insert(s.postFavorites).values({ userId, postId });
    await db.update(s.posts).set({ favorites: sql`${s.posts.favorites} + 1` }).where(eq(s.posts.id, postId));
  }
  const [p] = await db.select({ favorites: s.posts.favorites }).from(s.posts).where(eq(s.posts.id, postId));
  return { favorited: !exists, favorites: p?.favorites ?? 0 };
}

export async function sharePost(postId: number) {
  const db = await getDb();
  await db.update(s.posts).set({ shares: sql`${s.posts.shares} + 1` }).where(eq(s.posts.id, postId));
}

export async function addComment(userId: number, postId: number, content: string) {
  const db = await getDb();
  const text = content.trim();
  assert(text.length >= 1 && text.length <= 300, 400, "评论内容 1-300 字");
  const [post] = await db.select().from(s.posts).where(eq(s.posts.id, postId));
  assert(post && post.status === "normal", 404, "内容不存在");
  const [me] = await db.select().from(s.users).where(eq(s.users.id, userId));
  const [c] = await db.insert(s.comments).values({ postId, userId, content: text, city: me?.city?.replace(/市$/, "") }).returning();
  await db.update(s.posts).set({ comments: sql`${s.posts.comments} + 1` }).where(eq(s.posts.id, postId));
  if (post.userId !== userId) await notify(post.userId, "community", `${me?.nickname} 评论了你的动态`, text.slice(0, 40), `/community/${postId}`);
  return c;
}

export async function toggleFollow(userId: number, targetId: number) {
  assert(userId !== targetId, 400, "不能关注自己");
  const db = await getDb();
  const where = and(eq(s.follows.followerId, userId), eq(s.follows.followeeId, targetId));
  const exists = (await db.$count(s.follows, where)) > 0;
  if (exists) await db.delete(s.follows).where(where);
  else {
    await db.insert(s.follows).values({ followerId: userId, followeeId: targetId });
    const [me] = await db.select({ nickname: s.users.nickname }).from(s.users).where(eq(s.users.id, userId));
    await notify(targetId, "community", "你有新的粉丝", `${me?.nickname} 关注了你`);
  }
  return { following: !exists };
}

export async function createPost(
  userId: number,
  input: { kind: "post" | "buddy"; content: string; images: string[]; topics: string[]; location?: string; eventId?: number; buddySport?: string; buddyTime?: Date | null; buddyPeople?: number },
) {
  const db = await getDb();
  const content = input.content.trim();
  assert(content.length >= 2 && content.length <= 1000, 400, "内容 2-1000 字");
  assert(input.images.length <= 9, 400, "最多 9 张图片");
  if (input.kind === "buddy") {
    assert(input.buddySport, 400, "请选择运动项目");
    assert(input.buddyTime, 400, "请选择约球时间");
  }
  const [me] = await db.select().from(s.users).where(eq(s.users.id, userId));
  const topics = [...new Set(input.topics.map((t) => t.replace(/^#/, "").trim()).filter(Boolean))].slice(0, 5);
  const [p] = await db
    .insert(s.posts)
    .values({
      userId,
      kind: input.kind,
      content,
      images: input.images,
      topics,
      city: me?.city,
      location: input.location || null,
      eventId: input.eventId || null,
      buddySport: input.buddySport || null,
      buddyTime: input.buddyTime || null,
      buddyPeople: input.buddyPeople || null,
    })
    .returning();
  for (const t of topics) {
    const [existing] = await db.select().from(s.topics).where(eq(s.topics.name, t));
    if (existing) await db.update(s.topics).set({ discussions: sql`${s.topics.discussions} + 1` }).where(eq(s.topics.id, existing.id));
    else await db.insert(s.topics).values({ name: t, discussions: 1, sort: 99 });
  }
  return p;
}

export async function deletePost(userId: number, postId: number) {
  const db = await getDb();
  const [p] = await db.select().from(s.posts).where(eq(s.posts.id, postId));
  assert(p && p.userId === userId, 404, "内容不存在");
  await db.update(s.posts).set({ status: "hidden" }).where(eq(s.posts.id, postId));
}

export async function hotTopics(limit = 5) {
  const db = await getDb();
  return db.select().from(s.topics).orderBy(desc(s.topics.hot), desc(s.topics.discussions)).limit(limit);
}

export async function userProfile(userId: number, viewerId?: number | null) {
  const db = await getDb();
  const [u] = await db.select(authorCols).from(s.users).where(eq(s.users.id, userId));
  if (!u) return null;
  const [followers, followingCount, postCount] = await Promise.all([
    db.$count(s.follows, eq(s.follows.followeeId, userId)),
    db.$count(s.follows, eq(s.follows.followerId, userId)),
    db.$count(s.posts, and(eq(s.posts.userId, userId), eq(s.posts.status, "normal"))),
  ]);
  const following = viewerId ? (await db.$count(s.follows, and(eq(s.follows.followerId, viewerId), eq(s.follows.followeeId, userId)))) > 0 : false;
  return { user: u, followers, followingCount, postCount, following };
}
