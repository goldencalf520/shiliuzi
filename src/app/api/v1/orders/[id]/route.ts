import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { getOrderDetail } from "@/server/services/orders";
import { ApiError } from "@/server/errors";

export const GET = route(async (_req, ctx) => {
  const user = await requireUser();
  const d = await getOrderDetail(await idParam(ctx), { userId: user.id, admin: user.role === "admin" });
  if (!d) throw new ApiError(404, "订单不存在");
  return d;
});
