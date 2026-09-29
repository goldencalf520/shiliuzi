import { route, query } from "@/server/api";
import { listProducts } from "@/server/services/mall";

export const GET = route(async (req) => {
  const q = query(req);
  return listProducts({ q: q.str("q"), category: q.str("category"), stub: q.str("stub") === "1", sort: q.str("sort") as "sales" | "price" | "new" | undefined, limit: q.num("limit") });
});
