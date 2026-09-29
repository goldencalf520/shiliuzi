import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { adminTags, saveTag } from "@/server/services/admin";

export const GET = route(async () => {
  await requireAdmin();
  return adminTags();
});

export const POST = route(async (req) => {
  await requireAdmin();
  return saveTag(await readJson(req, z.object({ id: z.number().int().optional(), name: z.string(), sort: z.number().int(), enabled: z.boolean() })));
});
