import { z } from "zod";
import { route, readJson, idParam } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { updateCompanyFlags } from "@/server/services/industry";

export const POST = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const patch = await readJson(req, z.object({ recommended: z.boolean().optional(), provinceLeader: z.boolean().optional(), status: z.enum(["listed", "hidden"]).optional() }));
  return updateCompanyFlags(admin.id, await idParam(ctx), patch);
});
