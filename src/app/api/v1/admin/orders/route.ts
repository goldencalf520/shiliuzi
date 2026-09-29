import { route, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { adminOrders } from "@/server/services/admin";

export const GET = route(async (req) => {
  await requireAdmin();
  const q = query(req);
  return adminOrders({ kind: q.str("kind"), status: q.str("status"), q: q.str("q") });
});
