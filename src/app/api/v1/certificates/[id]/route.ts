import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { getCertificate } from "@/server/services/certificates";
import { ApiError } from "@/server/errors";

export const GET = route(async (_req, ctx) => {
  const c = await getCertificate(await idParam(ctx), (await requireUser()).id);
  if (!c) throw new ApiError(404, "证书不存在");
  return c;
});
