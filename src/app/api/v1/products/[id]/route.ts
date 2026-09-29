import { route, idParam } from "@/server/api";
import { getProduct } from "@/server/services/mall";
import { ApiError } from "@/server/errors";

export const GET = route(async (_req, ctx) => {
  const d = await getProduct(await idParam(ctx));
  if (!d || d.product.status !== "on") throw new ApiError(404, "商品不存在或已下架");
  return d;
});
