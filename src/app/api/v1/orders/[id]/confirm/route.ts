import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { confirmReceipt } from "@/server/services/orders";

export const POST = route(async (_req, ctx) => {
  await confirmReceipt((await requireUser()).id, await idParam(ctx));
  return { ok: true };
});
