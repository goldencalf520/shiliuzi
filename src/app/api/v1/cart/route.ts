import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { addToCart, listCart, setAllChecked } from "@/server/services/mall";

export const GET = route(async () => listCart((await requireUser()).id));

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ productId: z.number().int(), spec: z.string().max(40).default(""), qty: z.number().int().min(1).max(99).default(1) }));
  return addToCart(user.id, body.productId, body.spec, body.qty);
});

/** check / uncheck all */
export const PATCH = route(async (req) => {
  const user = await requireUser();
  const { checked } = await readJson(req, z.object({ checked: z.boolean() }));
  await setAllChecked(user.id, checked);
  return { ok: true };
});
