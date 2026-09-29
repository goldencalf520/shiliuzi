import { route, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { listRegistrations } from "@/server/services/organizer";

export const GET = route(async (req) => {
  const { org } = await requireOrg("organizer");
  const q = query(req);
  return listRegistrations(org.id, {
    tab: q.str("tab") as "all" | "athlete" | "audience" | undefined,
    audit: q.str("audit"),
    status: q.str("status"),
    eventId: q.num("eventId"),
    ticketTypeId: q.num("ticketTypeId"),
    q: q.str("q"),
  });
});
