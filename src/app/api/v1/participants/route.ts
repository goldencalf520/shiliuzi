import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { addParticipant, listParticipants } from "@/server/services/users";

export const GET = route(async () => listParticipants((await requireUser()).id));

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ name: z.string(), idNo: z.string(), phone: z.string(), code: z.string(), relation: z.enum(["family", "friend"]) }));
  return addParticipant(user.id, body);
});
