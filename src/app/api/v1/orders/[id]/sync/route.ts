import { and, eq } from "drizzle-orm";
import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { ApiError } from "@/server/errors";
import { markOrderPaid } from "@/server/services/orders";
import { queryTransaction, wechatPayEnabled } from "@/server/wechat";

/** Called by the mini program right after wx.requestPayment succeeds, in case the callback is delayed. */
export const POST = route(async (_req, ctx) => {
  const user = await requireUser();
  const db = await getDb();
  const [o] = await db.select().from(s.orders).where(and(eq(s.orders.id, await idParam(ctx)), eq(s.orders.userId, user.id)));
  if (!o) throw new ApiError(404, "订单不存在");
  if (o.status === "pending" && wechatPayEnabled()) {
    const tx = await queryTransaction(o.orderNo);
    if (tx.trade_state === "SUCCESS") {
      const paid = await markOrderPaid(o.id, { payMethod: "wxpay", tradeNo: tx.transaction_id, amount: tx.amount?.total });
      return { id: paid.id, status: paid.status };
    }
  }
  return { id: o.id, status: o.status };
});
