import type { TicketTypeRow } from "@/lib/types";

/** Where to go after picking a ticket type (same rules as the web flow) */
export function nextStepUrl(eventId: number | string, t: Pick<TicketTypeRow, "id" | "kind" | "mode" | "agreementEnabled">, realname: string) {
  const needPeople = realname === "idcard" || realname === "face" || t.mode === "team" || t.kind === "athlete";
  if (t.agreementEnabled && (t.kind === "athlete" || t.kind === "family")) return `/package-event/pages/agreement/index?id=${eventId}&tt=${t.id}`;
  return needPeople ? `/package-event/pages/participants/index?id=${eventId}&tt=${t.id}` : `/package-event/pages/confirm/index?id=${eventId}&tt=${t.id}`;
}
