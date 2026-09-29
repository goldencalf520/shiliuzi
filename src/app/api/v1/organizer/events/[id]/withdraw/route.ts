import { route, idParam } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { withdrawReview } from "@/server/services/organizer";

export const POST = route(async (_req, ctx) => {
  await withdrawReview((await requireOrg("organizer")).org.id, await idParam(ctx));
  return { ok: true };
});
