import { route, idParam } from "@/server/api";
import { sharePost } from "@/server/services/community";

export const POST = route(async (_req, ctx) => {
  await sharePost(await idParam(ctx));
  return { ok: true };
});
