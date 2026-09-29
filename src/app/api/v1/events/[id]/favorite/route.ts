import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { toggleEventFavorite } from "@/server/services/events";

export const POST = route(async (_req, ctx) => toggleEventFavorite((await requireUser()).id, await idParam(ctx)));
