import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { deleteEventProduct, saveEventProduct } from "@/server/services/organizer";

const EventProductSchema = z.object({
  spuId: z.string().max(40),
  skuId: z.string().max(40).default("0"),
  commissionRate: z.number().min(0).max(50),
  sort: z.number().int(),
  ruleSnapshot: z.string().max(500),
  enabled: z.boolean(),
});

export const PUT = route(async (req, ctx) => {
  const { org } = await requireOrg("organizer");
  const p = await saveEventProduct(org.id, await idParam(ctx), await readJson(req, EventProductSchema), await idParam(ctx, "pid"));
  return { id: p.id };
});

export const DELETE = route(async (_req, ctx) => {
  await deleteEventProduct((await requireOrg("organizer")).org.id, await idParam(ctx), await idParam(ctx, "pid"));
  return { ok: true };
});
