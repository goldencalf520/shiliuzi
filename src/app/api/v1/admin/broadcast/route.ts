import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { broadcast } from "@/server/services/admin";

export const POST = route(async (req) => {
  const admin = await requireAdmin();
  const b = await readJson(req, z.object({ title: z.string().max(30), content: z.string().max(300), link: z.string().max(200).optional() }));
  return broadcast(admin.id, b.title, b.content, b.link);
});
