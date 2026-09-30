import { route, readJson, idParam } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { cityInput } from "@/server/industry-input";
import { deleteCity, saveCity } from "@/server/services/industry";

export const PUT = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const { provinceId, ...input } = await readJson(req, cityInput);
  return saveCity(admin.id, await idParam(ctx), provinceId, input);
});

export const DELETE = route(async (_req, ctx) => {
  const admin = await requireAdmin();
  return deleteCity(admin.id, await idParam(ctx));
});
