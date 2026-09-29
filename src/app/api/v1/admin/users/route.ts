import { route, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { adminUsers } from "@/server/services/admin";

export const GET = route(async (req) => {
  await requireAdmin();
  const q = query(req);
  return adminUsers({ q: q.str("q"), role: q.str("role") });
});
