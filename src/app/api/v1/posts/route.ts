import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { getCurrentUser, requireUser } from "@/server/auth";
import { createPost, listPosts, type FeedTab } from "@/server/services/community";

export const GET = route(async (req) => {
  const user = await getCurrentUser();
  const q = query(req);
  return listPosts({ tab: (q.str("tab") as FeedTab) ?? "recommend", userId: user?.id, city: user?.city ?? undefined, topic: q.str("topic"), limit: q.num("limit") });
});

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(
    req,
    z.object({
      kind: z.enum(["post", "buddy"]).default("post"),
      content: z.string(),
      images: z.array(z.string()).max(9).default([]),
      topics: z.array(z.string().max(20)).max(5).default([]),
      location: z.string().max(40).optional(),
      eventId: z.number().int().optional(),
      buddySport: z.string().max(10).optional(),
      buddyTime: z.string().optional(),
      buddyPeople: z.number().int().min(2).max(50).optional(),
    }),
  );
  const p = await createPost(user.id, { ...body, buddyTime: body.buddyTime ? new Date(body.buddyTime) : null });
  return { id: p.id };
});
