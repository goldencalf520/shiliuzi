import { route, ApiError } from "@/server/api";
import { getProvince } from "@/server/services/industry";

export const GET = route(async (_req, ctx) => {
  const d = await getProvince((await ctx.params).code);
  if (!d) throw new ApiError(404, "省份不存在");
  return d;
});
