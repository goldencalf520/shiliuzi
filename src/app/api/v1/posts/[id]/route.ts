import { route, idParam } from "@/server/api";
import { getCurrentUser, requireUser } from "@/server/auth";
import { deletePost, getPost } from "@/server/services/community";
import { ApiError } from "@/server/errors";

export const GET = route(async (_req, ctx) => {
  const user = await getCurrentUser();
  const p = await getPost(await idParam(ctx), user?.id);
  if (!p) throw new ApiError(404, "内容不存在或已删除");
  return p;
});

export const DELETE = route(async (_req, ctx) => {
  await deletePost((await requireUser()).id, await idParam(ctx));
  return { ok: true };
});
