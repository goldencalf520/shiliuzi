import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { createMallOrder } from "@/server/services/orders";

const Item = z.object({ productId: z.number().int(), spec: z.string().max(40).optional(), qty: z.number().int().min(1).max(99), cartItemId: z.number().int().optional() });

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(
    req,
    z.object({
      items: z.array(Item).min(1).max(50),
      delivery: z.enum(["express", "pickup"]),
      addressId: z.number().int().optional(),
      couponId: z.number().int().optional(),
      usePoints: z.boolean().optional(),
      remark: z.string().max(100).optional(),
    }),
  );
  const o = await createMallOrder(user.id, body);
  return { id: o.id, orderNo: o.orderNo, status: o.status, payAmount: o.payAmount };
});
