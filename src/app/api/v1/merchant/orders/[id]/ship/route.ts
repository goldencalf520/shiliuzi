import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { shipOrder } from "@/server/services/orders";

export const POST = route(async (req, ctx) => {
  const { org } = await requireOrg("merchant");
  const { trackingNo } = await readJson(req, z.object({ trackingNo: z.string().max(40).default("") }));
  await shipOrder(await idParam(ctx), org.id, trackingNo);
  return { ok: true };
});
