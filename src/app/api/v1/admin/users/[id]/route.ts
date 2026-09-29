import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { setUserState } from "@/server/services/admin";

export const PATCH = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const body = await readJson(req, z.object({ banned: z.boolean().optional(), role: z.enum(["user", "admin"]).optional() }));
  await setUserState(admin.id, await idParam(ctx), body);
  return { ok: true };
});
