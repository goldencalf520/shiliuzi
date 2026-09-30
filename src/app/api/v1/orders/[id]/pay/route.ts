import { z } from "zod";
import { route, readJson, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { payOrder } from "@/server/services/orders";

/**
 * channel "wxpay" (mini program): returns `payment` for wx.requestPayment; the order becomes paid
 * when WeChat's signed callback arrives (/api/v1/pay/wxpay/notify).
 * channel "mock" (default, demo): marks the order paid immediately — disabled once WeChat Pay is configured
 * unless ALLOW_MOCK_PAY=1.
 */
export const POST = route(async (req, ctx) => {
  const user = await requireUser();
  const { channel } = await readJson(req, z.object({ channel: z.enum(["mock", "wxpay"]).default("mock") }));
  const r = await payOrder(user.id, await idParam(ctx), channel);
  return { id: r.order.id, status: r.order.status, payment: r.payment };
});
