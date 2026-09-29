import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { deleteParticipant, updateParticipant } from "@/server/services/users";

export const PATCH = route(async (req, ctx) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ phone: z.string().optional(), relation: z.enum(["family", "friend"]).optional() }));
  return updateParticipant(user.id, await idParam(ctx), body);
});

export const DELETE = route(async (_req, ctx) => {
  const user = await requireUser();
  await deleteParticipant(user.id, await idParam(ctx));
  return { ok: true };
});
