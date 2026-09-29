import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { toggleFavorite } from "@/server/services/community";

export const POST = route(async (_req, ctx) => toggleFavorite((await requireUser()).id, await idParam(ctx)));
