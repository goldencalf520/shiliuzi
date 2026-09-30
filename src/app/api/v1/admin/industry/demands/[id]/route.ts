import { z } from "zod";
import { route, readJson, idParam } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { handleDemand } from "@/server/services/industry";

export const POST = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const { status, note } = await readJson(req, z.object({ status: z.enum(["pending", "contacted", "closed"]), note: z.string().max(200).optional() }));
  return handleDemand(admin.id, await idParam(ctx), status, note);
});
