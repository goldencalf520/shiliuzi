import { route } from "@/server/api";
import { requireUser } from "@/server/auth";
import { getTicketByCode } from "@/server/services/tickets";
import { ApiError } from "@/server/errors";

export const GET = route(async (_req, ctx) => {
  const user = await requireUser();
  const d = await getTicketByCode((await ctx.params).code, user.id);
  if (!d) throw new ApiError(404, "电子票不存在");
  return d;
});
