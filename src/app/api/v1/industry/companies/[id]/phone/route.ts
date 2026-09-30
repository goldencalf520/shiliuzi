import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { companyPhone } from "@/server/services/industry";

/** 查看电话：登录后返回完整号码 */
export const GET = route(async (_req, ctx) => {
  const user = await requireUser();
  return companyPhone(user.id, await idParam(ctx));
});
