import { route, idParam } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { deleteBanner } from "@/server/services/admin";

export const DELETE = route(async (_req, ctx) => {
  await requireAdmin();
  await deleteBanner(await idParam(ctx));
  return { ok: true };
});
