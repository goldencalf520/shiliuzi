import { route } from "@/server/api";
import { requireUser } from "@/server/auth";
import { clearHistory, listHistory } from "@/server/services/industry";

export const GET = route(async () => listHistory((await requireUser()).id));
export const DELETE = route(async () => clearHistory((await requireUser()).id));
