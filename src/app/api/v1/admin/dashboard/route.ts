import { route } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { adminDashboard } from "@/server/services/admin";

export const GET = route(async () => {
  await requireAdmin();
  return adminDashboard();
});
