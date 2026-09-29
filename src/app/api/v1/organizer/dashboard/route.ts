import { route } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { organizerDashboard } from "@/server/services/organizer";

export const GET = route(async () => organizerDashboard((await requireOrg("organizer")).org.id));
