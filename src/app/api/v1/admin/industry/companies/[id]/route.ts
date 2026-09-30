import { z } from "zod";
import { route, readJson, idParam } from "@/server/api";
import { requireAdmin } from "@/server/auth";
import { companyInput } from "@/server/industry-input";
import { saveCompany, updateCompanyFlags } from "@/server/services/industry";

/** 列表快捷操作：首页推荐 / 省级龙头 / 隐藏 */
export const POST = route(async (req, ctx) => {
  const admin = await requireAdmin();
  const patch = await readJson(req, z.object({ recommended: z.boolean().optional(), provinceLeader: z.boolean().optional(), status: z.enum(["listed", "hidden"]).optional() }));
  return updateCompanyFlags(admin.id, await idParam(ctx), patch);
});

/** 编辑企业资料 */
export const PUT = route(async (req, ctx) => {
  const admin = await requireAdmin();
  return saveCompany(admin.id, await idParam(ctx), await readJson(req, companyInput));
});
