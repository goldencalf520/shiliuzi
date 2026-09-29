import { route, idParam } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { deleteTag } from "@/server/services/admin";

export const DELETE = route(async (_req, ctx) => {
  await requireAdmin();
  await deleteTag(await idParam(ctx));
  return { ok: true };
});
