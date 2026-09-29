import { route, idParam } from "@/server/api";
import { requireUser } from "@/server/auth";
import { toggleFollow } from "@/server/services/community";

export const POST = route(async (_req, ctx) => toggleFollow((await requireUser()).id, await idParam(ctx)));
