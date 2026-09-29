import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { listAddresses, saveAddress } from "@/server/services/users";

export const GET = route(async () => listAddresses((await requireUser()).id));

export const POST = route(async (req) => {
  const user = await requireUser();
  const body = await readJson(req, z.object({ id: z.number().optional(), name: z.string(), phone: z.string(), region: z.string(), detail: z.string(), isDefault: z.boolean().optional() }));
  return saveAddress(user.id, body);
});
