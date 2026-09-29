import { z } from "zod";
import { route, readJson, idParam, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { mySummary } from "@/server/services/users";

export const GET = route(async () => mySummary((await requireUser()).id));
