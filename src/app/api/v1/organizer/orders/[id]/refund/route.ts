import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { processRefund, rejectRefund } from "@/server/services/orders";

/** approve = process refund (also usable proactively on a paid order); reject = decline user's request */
export const POST = route(async (req, ctx) => {
  const { org } = await requireOrg("organizer");
  const { action, reason } = await readJson(req, z.object({ action: z.enum(["approve", "reject"]), reason: z.string().max(100).optional() }));
  if (action === "approve") await processRefund(await idParam(ctx), { orgId: org.id, reason });
  else await rejectRefund(await idParam(ctx), org.id);
  return { ok: true };
});
