import { route, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { eventDataCenter } from "@/server/services/organizer";

export const GET = route(async (req) => eventDataCenter((await requireOrg("organizer")).org.id, query(req).num("eventId")));
