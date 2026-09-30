import { route, idParam, query, ApiError } from "@/server/api";
import { getCurrentUser } from "@/server/auth";
import { getCity, listCompanies, recordView } from "@/server/services/industry";

export const GET = route(async (req, ctx) => {
  const id = await idParam(ctx);
  const q = query(req);
  const user = await getCurrentUser();
  const d = await getCity(id, user?.id);
  if (!d) throw new ApiError(404, "地区不存在");
  if (user) await recordView(user.id, "city", id);
  const companies = await listCompanies({
    cityId: id,
    industry: q.str("industry"),
    tag: q.str("tag"),
    scale: q.str("scale"),
    age: q.str("age"),
    limit: q.size,
    offset: (q.page - 1) * q.size,
  });
  return { ...d, companies };
});
