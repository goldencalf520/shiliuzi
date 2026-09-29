import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { setDefaultParticipant } from "@/server/services/users";

export const POST = route(async (_req, ctx) => {
  const user = await requireUser();
  await setDefaultParticipant(user.id, await idParam(ctx));
  return { ok: true };
});
