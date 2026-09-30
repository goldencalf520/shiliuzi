import { route, query } from "@/server/api";
import { listCompanies } from "@/server/services/industry";

export const GET = route(async (req) => {
  const q = query(req);
  return listCompanies({
    q: q.str("q"),
    provinceId: q.num("provinceId"),
    cityId: q.num("cityId"),
    industry: q.str("industry"),
    tag: q.str("tag"),
    scale: q.str("scale"),
    age: q.str("age"),
    recommended: q.str("recommended") === "1",
    limit: q.size,
    offset: (q.page - 1) * q.size,
  });
});
