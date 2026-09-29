import { route, idParam } from "@/server/api";
import { getCurrentUser } from "@/server/auth";
import { getEventDetail } from "@/server/services/events";
import { ApiError } from "@/server/errors";

export const GET = route(async (_req, ctx) => {
  const user = await getCurrentUser();
  const d = await getEventDetail(await idParam(ctx), user?.id, { countView: true });
  if (!d || !["published", "offline"].includes(d.event.status)) throw new ApiError(404, "赛事不存在");
  return d;
});
