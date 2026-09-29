import { route, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { adminOrgs } from "@/server/services/admin";

export const GET = route(async (req) => {
  await requireAdmin();
  const q = query(req);
  return adminOrgs({ type: q.str("type"), status: q.str("status") });
});
