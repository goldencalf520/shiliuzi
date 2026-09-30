import { route, idParam, ApiError } from "@/server/api";
import { getCurrentUser } from "@/server/auth";
import { getCompany, recordView } from "@/server/services/industry";

export const GET = route(async (_req, ctx) => {
  const id = await idParam(ctx);
  const user = await getCurrentUser();
  const d = await getCompany(id, { userId: user?.id, countView: true });
  if (!d) throw new ApiError(404, "企业不存在");
  if (user) await recordView(user.id, "company", id);
  const { contactPhone, ...company } = d.company;
  return { ...d, company: { ...company, hasPhone: !!contactPhone } };
});
