import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { addComment } from "@/server/services/community";

export const POST = route(async (req, ctx) => {
  const user = await requireUser();
  const { content } = await readJson(req, z.object({ content: z.string() }));
  return addComment(user.id, await idParam(ctx), content);
});
