import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { moderatePost } from "@/server/services/admin";

export const PATCH = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const { status, pinned, reason } = await readJson(req, z.object({ status: z.enum(["normal", "hidden"]).optional(), pinned: z.boolean().optional(), reason: z.string().max(100).optional() }));
  await moderatePost(admin.id, await idParam(ctx), { status, pinned }, reason);
  return { ok: true };
});
