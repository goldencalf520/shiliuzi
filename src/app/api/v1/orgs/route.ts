import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { applyOrg, myOrgs } from "@/server/services/orgs";

export const GET = route(async () => myOrgs((await requireUser()).id));

/** 商家 / 赛事方 入驻申请 */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(
    req,
    z.object({
      type: z.enum(["merchant", "organizer"]),
      kind: z.enum(["individual", "company", "brand"]),
      name: z.string().max(40),
      category: z.string().max(40),
      address: z.string().max(100),
      contactName: z.string().max(20),
      contactPhone: z.string(),
      licenses: z.array(z.object({ name: z.string().max(20), image: z.string().optional() })).max(8),
      bank: z.object({ method: z.string(), bank: z.string().max(60), account: z.string().max(40) }),
    }),
  );
  const o = await applyOrg(user.id, body);
  return { id: o.id, status: o.status };
});
