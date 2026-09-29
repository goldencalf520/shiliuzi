import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { auditRegistration } from "@/server/services/orders";

export const POST = route(async (req, ctx) => {
  const { org } = await requireOrg("organizer");
  const { approve, reason } = await readJson(req, z.object({ approve: z.boolean(), reason: z.string().max(100).optional() }));
  await auditRegistration(await idParam(ctx), approve, reason, org.id);
  return { ok: true };
});
