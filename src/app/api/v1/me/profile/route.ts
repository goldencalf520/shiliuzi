import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { updateProfile } from "@/server/services/users";

export const PATCH = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ nickname: z.string().optional(), city: z.string().optional(), bio: z.string().optional(), avatar: z.string().optional() }));
  const u = await updateProfile(user.id, body);
  return { id: u.id, nickname: u.nickname };
});
