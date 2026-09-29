import { route, query } from "@/server/api";
import { requireUser, getApprovedOrg } from "@/server/auth";
import { listVerifications } from "@/server/services/tickets";

export const GET = route(async (req) => {
  const user = await requireUser();
  const as = query(req).str("as") === "organizer" ? "organizer" : "merchant";
  const org = await getApprovedOrg(user.id, as);
  return listVerifications(org ? [org.id] : [], 100);
});
