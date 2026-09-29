import { route, idParam } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { copyEvent } from "@/server/services/organizer";

export const POST = route(async (_req, ctx) => {
  const ev = await copyEvent((await requireOrg("organizer")).org.id, await idParam(ctx));
  return { id: ev.id };
});
