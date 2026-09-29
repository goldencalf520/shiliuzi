import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { notifyRegistrants } from "@/server/services/organizer";

export const POST = route(async (req) => {
  const { org } = await requireOrg("organizer");
  const b = await readJson(req, z.object({ eventId: z.number().int(), title: z.string().max(30), content: z.string().max(300) }));
  return notifyRegistrants(org.id, b.eventId, b.title, b.content);
});
