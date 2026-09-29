import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { issueCertificate, resultCandidates } from "@/server/services/organizer";

export const GET = route(async (req) => {
  const { org } = await requireOrg("organizer");
  return resultCandidates(org.id, Number(query(req).num("eventId")));
});

export const POST = route(async (req) => {
  const { org, user } = await requireOrg("organizer");
  const body = await readJson(
    req,
    z.object({ eventId: z.number().int(), holderId: z.number().int(), award: z.enum(["champion", "runnerup", "third", "excellent", "finisher"]), score: z.string().max(20).optional(), groupName: z.string().max(20).optional() }),
  );
  const c = await issueCertificate(org.id, user.id, body);
  return { id: c.id, certNo: c.certNo };
});
