import { route, idParam } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { submitForReview } from "@/server/services/organizer";

export const POST = route(async (_req, ctx) => {
  await submitForReview((await requireOrg("organizer")).org.id, await idParam(ctx));
  return { ok: true };
});
