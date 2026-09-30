import { route, query } from "@/server/api";
import { listBanners } from "@/server/services/events";

export const GET = route(async (req) => listBanners(query(req).str("position") === "mall" ? "mall" : "home"));
