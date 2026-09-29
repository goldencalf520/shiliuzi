import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { saveEventProduct } from "@/server/services/organizer";

const EventProductSchema = z.object({
  spuId: z.string().max(40),
  skuId: z.string().max(40).default("0"),
  commissionRate: z.number().min(0).max(50),
  sort: z.number().int(),
  ruleSnapshot: z.string().max(500),
  enabled: z.boolean(),
});

export const POST = route(async (req, ctx) => {
  const { org } = await requireOrg("organizer");
  const p = await saveEventProduct(org.id, await idParam(ctx), await readJson(req, EventProductSchema));
  return { id: p.id };
});
