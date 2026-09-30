import { route, readJson } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { cityInput } from "@/server/industry-input";
import { saveCity } from "@/server/services/industry";

export const POST = route(async (req) => {
  const admin = await requireAdmin();
  const { provinceId, ...input } = await readJson(req, cityInput);
  return saveCity(admin.id, null, provinceId, input);
});
