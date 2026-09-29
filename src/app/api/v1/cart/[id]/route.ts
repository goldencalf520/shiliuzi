import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { removeCartItems, updateCartItem } from "@/server/services/mall";

export const PATCH = route(async (req, ctx) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ qty: z.number().int().optional(), checked: z.boolean().optional() }));
  await updateCartItem(user.id, await idParam(ctx), body);
  return { ok: true };
});

export const DELETE = route(async (_req, ctx) => {
  await removeCartItems((await requireUser()).id, [await idParam(ctx)]);
  return { ok: true };
});
