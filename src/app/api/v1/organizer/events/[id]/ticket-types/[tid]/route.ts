import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { deleteTicketType, saveTicketType } from "@/server/services/organizer";

const TicketTypeSchema = z.object({
  name: z.string(),
  kind: z.enum(["athlete", "audience", "family", "vip"]),
  mode: z.enum(["individual", "team"]),
  desc: z.string().max(20).optional(),
  price: z.number().int().min(0),
  quota: z.number().int().min(0),
  teamMin: z.number().int().min(1).default(1),
  teamMax: z.number().int().min(1).default(1),
  needQualification: z.boolean().default(false),
  qualificationReq: z.string().max(200).optional(),
  agreementEnabled: z.boolean().default(true),
  minAge: z.number().int().min(0).max(100).nullable().default(null),
  maxAge: z.number().int().min(0).max(100).nullable().default(null),
  gender: z.enum(["any", "male", "female"]).default("any"),
  extraFields: z.array(z.object({ name: z.string().max(10), required: z.boolean() })).max(10).default([]),
  refundRule: z.object({ type: z.enum(["before_deadline", "before_start", "none"]), ratio: z.number().min(0).max(100), hours: z.number().int().optional() }),
  settleTrigger: z.enum(["deadline", "verify"]).default("deadline"),
  settleDays: z.number().int().min(1).max(60).default(7),
  sort: z.number().int().default(10),
  enabled: z.boolean().optional(),
});

export const PUT = route(async (req, ctx) => {
  const { org } = await requireOrg("organizer");
  const t = await saveTicketType(org.id, await idParam(ctx), await readJson(req, TicketTypeSchema), await idParam(ctx, "tid"));
  return { id: t.id };
});

export const DELETE = route(async (_req, ctx) => deleteTicketType((await requireOrg("organizer")).org.id, await idParam(ctx), await idParam(ctx, "tid")));
