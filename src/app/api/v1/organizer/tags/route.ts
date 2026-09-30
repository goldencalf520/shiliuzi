import { route } from "@/server/api";
import { requireOrg } from "@/server/auth";
import { listEventTags } from "@/server/services/events";

/** Enabled tag library (configured by the platform admin) */
export const GET = route(async () => {
  await requireOrg("organizer");
  return listEventTags();
});
