import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { payOrder } from "@/server/services/orders";

/**
 * Demo payment: marks the order paid immediately.
 * Mini program phase: return wx.requestPayment params from a WeChat Pay JSAPI prepay call here,
 * and move the "mark paid" logic into a signed payment-notify webhook.
 */
export const POST = route(async (_req, ctx) => {
  const user = await requireUser();
  const o = await payOrder(user.id, await idParam(ctx));
  return { id: o.id, status: o.status };
});
