import { route, query } from "@/server/api";
import { listCompanies, searchAll } from "@/server/services/industry";

export const GET = route(async (req) => {
  const q = query(req);
  const kw = q.str("q") ?? "";
  const [regions, companies] = await Promise.all([
    searchAll(kw),
    listCompanies({ q: kw, provinceId: q.num("provinceId"), industry: q.str("industry"), tag: q.str("tag"), scale: q.str("scale"), age: q.str("age"), limit: q.size, offset: (q.page - 1) * q.size }),
  ]);
  return { ...regions, companies };
});
