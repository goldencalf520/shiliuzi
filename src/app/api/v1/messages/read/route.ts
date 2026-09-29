import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { markRead } from "@/server/services/messages";

export const POST = route(async (req) => {
  const user = await requireUser();
  const { ids } = await readJson(req, z.object({ ids: z.array(z.number().int()).optional() }));
  await markRead(user.id, ids);
  return { ok: true };
});
