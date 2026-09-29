import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { requestRefund } from "@/server/services/orders";

export const POST = route(async (req, ctx) => {
  const user = await requireUser();
  const { reason } = await readJson(req, z.object({ reason: z.string().max(100).default("") }));
  return requestRefund(user.id, await idParam(ctx), reason);
});
