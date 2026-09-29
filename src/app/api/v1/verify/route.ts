import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser, getApprovedOrg } from "@/server/auth";
import { verifyCode } from "@/server/services/tickets";
import { ApiError } from "@/server/errors";

/** 扫码/手动核销. `as` selects which of the operator's organisations is verifying. */
export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ text: z.string().min(1).max(200), as: z.enum(["merchant", "organizer"]), gate: z.string().max(40).optional() }));
  const org = await getApprovedOrg(user.id, body.as);
  if (!org && user.role !== "admin") throw new ApiError(403, "无核销权限");
  return verifyCode({
    text: body.text,
    operatorId: user.id,
    orgIds: org ? [org.id] : [],
    admin: user.role === "admin",
    gate: body.gate || (org?.name ?? "平台核销"),
  });
});
