import { route } from "@/server/api";
import { industryStats } from "@/server/services/industry";

export const GET = route(async () => industryStats());
