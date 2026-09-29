import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { quoteMallOrder } from "@/server/services/orders";

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ items: z.array(z.object({ productId: z.number().int(), qty: z.number().int().min(1), spec: z.string().optional() })).min(1), usePoints: z.boolean().optional() }));
  const q = await quoteMallOrder(user.id, body);
  return { amount: q.amount, stubDiscount: q.stubDiscount, stubs: q.stubs, availablePoints: q.availablePoints, pointsDiscount: q.pointsDiscount };
});
