import { route, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { listMyTickets } from "@/server/services/tickets";

export const GET = route(async (req) => listMyTickets((await requireUser()).id, query(req).str("kind") as "event" | "pickup" | undefined));
