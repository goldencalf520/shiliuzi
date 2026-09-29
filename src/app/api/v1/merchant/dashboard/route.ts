import { route } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { merchantDashboard } from "@/server/services/merchant";

export const GET = route(async () => merchantDashboard((await requireOrg("merchant")).org.id));
