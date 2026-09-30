import { route, readJson } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { companyInput } from "@/server/industry-input";
import { saveCompany } from "@/server/services/industry";

/** 新增企业 */
export const POST = route(async (req) => {
  const admin = await requireAdmin();
  return saveCompany(admin.id, null, await readJson(req, companyInput));
});
