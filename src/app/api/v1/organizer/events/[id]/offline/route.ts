import { route, idParam } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { takeOffline } from "@/server/services/organizer";

export const POST = route(async (_req, ctx) => {
  await takeOffline((await requireOrg("organizer")).org.id, await idParam(ctx));
  return { ok: true };
});
