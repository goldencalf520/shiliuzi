import { route } from "@/server/api";
import { listProvinces } from "@/server/services/industry";

export const GET = route(async () => listProvinces());
