import { route, query } from "@/server/api";
import { hotTopics } from "@/server/services/community";

export const GET = route(async (req) => hotTopics(query(req).num("limit") ?? 5));
