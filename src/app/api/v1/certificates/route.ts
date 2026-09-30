import { route } from "@/server/api";
import { requireUser } from "@/server/auth";
import { listMyCertificates } from "@/server/services/certificates";

export const GET = route(async () => listMyCertificates((await requireUser()).id));
