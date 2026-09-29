import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { verifyRealName } from "@/server/services/users";

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ name: z.string(), idNo: z.string(), face: z.boolean().default(false) }));
  const u = await verifyRealName(user.id, body);
  return { realName: u.realName, idNoMasked: u.idNoMasked };
});
