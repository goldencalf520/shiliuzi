import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { updateEventDetail } from "@/server/services/organizer";

const Detail = z.object({
  subtitle: z.string().max(40).optional(),
  notices: z.array(z.string().max(60)).max(20),
  intro: z.string().max(1000),
  gallery: z.array(z.string()).max(12),
  disclaimer: z.string().max(1000),
  forceReadSeconds: z.number().int().min(0).max(120),
  sponsors: z.array(z.object({ name: z.string().max(20), level: z.string().max(10), intro: z.string().max(60), url: z.string().max(200).optional(), logo: z.string().optional(), enabled: z.boolean() })).max(10),
  groups: z.array(z.object({ code: z.string().max(8), name: z.string().max(12), ages: z.string().max(12) })).max(8).optional(),
  schedule: z.array(z.object({ date: z.string(), title: z.string().max(30) })).max(20).optional(),
});

export const PUT = route(async (req, ctx) => {
  const { org } = await requireOrg("organizer");
  await updateEventDetail(org.id, await idParam(ctx), await readJson(req, Detail));
  return { ok: true };
});
