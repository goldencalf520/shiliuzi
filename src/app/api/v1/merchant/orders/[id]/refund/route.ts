import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { processRefund, rejectRefund } from "@/server/services/orders";

export const POST = route(async (req, ctx) => {
  const { org } = await requireOrg("merchant");
  const { action } = await readJson(req, z.object({ action: z.enum(["approve", "reject"]) }));
  if (action === "approve") await processRefund(await idParam(ctx), { orgId: org.id, full: true, reason: "商家同意退款" });
  else await rejectRefund(await idParam(ctx), org.id);
  return { ok: true };
});
