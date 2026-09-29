import { notFound } from "next/navigation";
import { pageOrg } from "@/server/auth";
import { getOwnedEvent } from "@/server/services/organizer";
import { NavBar } from "@/components/client";
import { EventDetailForm } from "@/components/organizer-client";

export const metadata = { title: "编辑图文详情" };

export default async function DetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const { org } = await pageOrg("organizer", `/organizer/events/${id}/detail`);
  const ev = await getOwnedEvent(org.id, id).catch(() => null);
  if (!ev) notFound();
  return (
    <div>
      <NavBar title="编辑图文详情" />
      <EventDetailForm
        eventId={ev.id}
        initial={{
          subtitle: ev.subtitle ?? "",
          notices: ev.notices.length ? ev.notices : [""],
          intro: ev.intro ?? "",
          gallery: ev.gallery,
          disclaimer: ev.disclaimer ?? "",
          forceReadSeconds: ev.forceReadSeconds,
          sponsors: ev.sponsors,
          groups: ev.groups,
          schedule: ev.schedule.map((s) => ({ ...s, date: s.date.slice(0, 10) })),
        }}
      />
    </div>
  );
}
