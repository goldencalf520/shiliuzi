import { route } from "@/server/api";
import { requireUser } from "@/server/auth";
import { listFavoriteEvents } from "@/server/services/events";

export const GET = route(async () => listFavoriteEvents((await requireUser()).id));
