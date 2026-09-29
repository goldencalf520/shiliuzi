import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { createEvent, listOrgEvents } from "@/server/services/organizer";

const date = z.string().nullable().transform((v) => (v ? new Date(v) : null));
const BasicSchema = z.object({
  title: z.string(),
  cover: z.string().nullable().optional(),
  sport: z.string(),
  mode: z.enum(["watch", "compete", "mixed"]),
  realnameMode: z.enum(["none", "phone", "idcard", "face"]),
  province: z.string().optional(),
  city: z.string().optional(),
  district: z.string().optional(),
  venue: z.string().max(40).optional(),
  address: z.string().max(100).optional(),
  lat: z.string().optional(),
  lng: z.string().optional(),
  startAt: date,
  endAt: date,
  regStartAt: date,
  regEndAt: date,
});

export const GET = route(async (req) => listOrgEvents((await requireOrg("organizer")).org.id, query(req).str("tab")));

export const POST = route(async (req) => {
  const { org } = await requireOrg("organizer");
  const ev = await createEvent(org.id, await readJson(req, BasicSchema));
  return { id: ev.id };
});
