import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { cancelOrder } from "@/server/services/orders";

export const POST = route(async (_req, ctx) => {
  await cancelOrder((await requireUser()).id, await idParam(ctx));
  return { ok: true };
});
