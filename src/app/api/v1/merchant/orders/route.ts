import { route, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { merchantOrders } from "@/server/services/merchant";

export const GET = route(async (req) => merchantOrders((await requireOrg("merchant")).org.id, query(req).str("status")));
