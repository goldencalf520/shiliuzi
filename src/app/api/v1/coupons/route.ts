import { route, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { listCoupons } from "@/server/services/users";

export const GET = route(async (req) => {
  const user = await requireUser();
  const q = query(req);
  return listCoupons(user.id, { usable: q.str("usable") === "1", scope: q.str("scope") as "event" | "mall" | undefined });
});
