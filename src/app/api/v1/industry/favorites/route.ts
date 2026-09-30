import { z } from "zod";
import { route, readJson } from "@/server/api";
import { requireUser } from "@/server/auth";
import { listFavorites, toggleFavorite } from "@/server/services/industry";

export const GET = route(async () => listFavorites((await requireUser()).id));

/** 收藏 / 取消收藏（切换） */
export const POST = route(async (req) => {
  const user = await requireUser();
  const { type, id } = await readJson(req, z.object({ type: z.enum(["company", "city"]), id: z.number().int().positive() }));
  return toggleFavorite(user.id, type, id);
});
