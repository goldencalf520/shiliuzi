import { z } from "zod";
import { route, readJson } from "@/server/api";
import { requireUser } from "@/server/auth";
import { createDemand, listMyDemands } from "@/server/services/industry";
import { DEMAND_DESC_MAX } from "@/shared/industry";

export const GET = route(async () => listMyDemands((await requireUser()).id));

export const POST = route(async (req) => {
  const user = await requireUser();
  const input = await readJson(
    req,
    z.object({
      kind: z.enum(["buy", "supply", "correction"]),
      description: z.string().max(DEMAND_DESC_MAX, `描述不能超过 ${DEMAND_DESC_MAX} 字`),
      provinceId: z.number().int().positive().nullish(),
      cityId: z.number().int().positive().nullish(),
      companyId: z.number().int().positive().nullish(),
      companyName: z.string().max(60).nullish(),
      contactName: z.string().max(20),
    }),
  );
  return createDemand(user, input);
});
