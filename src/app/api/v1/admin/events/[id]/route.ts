import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { reviewEvent, setEventFlags } from "@/server/services/admin";

/** review: { approve, reason } */
export const POST = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const { approve, reason } = await readJson(req, z.object({ approve: z.boolean(), reason: z.string().max(200).optional() }));
  await reviewEvent(admin.id, await idParam(ctx), approve, reason);
  return { ok: true };
});

export const PATCH = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const body = await readJson(req, z.object({ featured: z.boolean().optional(), status: z.enum(["offline", "published"]).optional() }));
  await setEventFlags(admin.id, await idParam(ctx), body);
  return { ok: true };
});
