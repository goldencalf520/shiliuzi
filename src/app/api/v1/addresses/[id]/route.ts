import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { deleteAddress } from "@/server/services/users";

export const DELETE = route(async (_req, ctx) => {
  const user = await requireUser();
  await deleteAddress(user.id, await idParam(ctx));
  return { ok: true };
});
