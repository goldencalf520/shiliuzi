import { route, readJson, idParam } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { provinceInput } from "@/server/industry-input";
import { saveProvince } from "@/server/services/industry";

export const PUT = route(async (req, ctx) => {
  const admin = await requireAdmin();
  return saveProvince(admin.id, await idParam(ctx), await readJson(req, provinceInput));
});
