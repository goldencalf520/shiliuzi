import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { createEventOrder, listMyOrders } from "@/server/services/orders";

export const GET = route(async (req) => {
  const user = await requireUser();
  const q = query(req);
  return listMyOrders(user.id, q.str("kind") as "event" | "mall" | undefined, q.str("status"));
});

/** Create an event registration / ticket order */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(
    req,
    z.object({
      eventId: z.number().int(),
      ticketTypeId: z.number().int(),
      participantIds: z.array(z.number().int()).max(20).default([]),
      quantity: z.number().int().min(1).max(10).optional(),
      identity: z.enum(["athlete", "audience", "parent"]).optional(),
      teamName: z.string().max(20).optional(),
      remark: z.string().max(50).optional(),
      extra: z.record(z.string(), z.string().max(60)).optional(),
      couponId: z.number().int().optional(),
      agreed: z.boolean().default(false),
    }),
  );
  const o = await createEventOrder(user.id, body);
  return { id: o.id, orderNo: o.orderNo, status: o.status, payAmount: o.payAmount };
});
