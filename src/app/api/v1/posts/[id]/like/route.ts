import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { toggleLike } from "@/server/services/community";

export const POST = route(async (_req, ctx) => toggleLike((await requireUser()).id, await idParam(ctx)));
