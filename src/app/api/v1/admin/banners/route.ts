import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { adminBanners, saveBanner } from "@/server/services/admin";

export const GET = route(async () => {
  await requireAdmin();
  return adminBanners();
});

export const POST = route(async (req) => {
  await requireAdmin();
  const body = await readJson(req, z.object({ id: z.number().int().optional(), position: z.enum(["home", "mall"]), title: z.string().max(30), image: z.string(), link: z.string().max(200).optional(), sort: z.number().int(), enabled: z.boolean() }));
  return saveBanner(body);
});
