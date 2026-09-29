import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { reviewOrg } from "@/server/services/admin";

export const POST = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const { action, reason } = await readJson(req, z.object({ action: z.enum(["approve", "reject", "disable", "enable"]), reason: z.string().max(200).optional() }));
  await reviewOrg(admin.id, await idParam(ctx), action, reason);
  return { ok: true };
});
