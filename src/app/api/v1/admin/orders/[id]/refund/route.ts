import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { processRefund, rejectRefund } from "@/server/services/orders";

export const POST = route(async (req, ctx) => {
  await requireAdmin();
  const { action, reason } = await readJson(req, z.object({ action: z.enum(["approve", "reject"]), reason: z.string().max(100).optional() }));
  if (action === "approve") await processRefund(await idParam(ctx), { reason: reason || "平台退款" });
  else await rejectRefund(await idParam(ctx));
  return { ok: true };
});
