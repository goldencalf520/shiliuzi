import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { updateEventTags } from "@/server/services/organizer";

export const PUT = route(async (req, ctx) => {
  const { org } = await requireOrg("organizer");
  const { tags } = await readJson(req, z.object({ tags: z.array(z.string().max(10)).max(8) }));
  await updateEventTags(org.id, await idParam(ctx), tags);
  return { ok: true };
});
