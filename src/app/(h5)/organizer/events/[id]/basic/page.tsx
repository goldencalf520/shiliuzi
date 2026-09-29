import { notFound } from "next/navigation";
import { pageOrg } from "@/server/auth";
import { getOwnedEvent } from "@/server/services/organizer";
import { NavBar } from "@/components/client";
import { EventBasicForm } from "@/components/organizer-client";

export const metadata = { title: "编辑基础信息" };

export default async function BasicPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const { org } = await pageOrg("organizer", `/organizer/events/${id}/basic`);
  const ev = await getOwnedEvent(org.id, id).catch(() => null);
  if (!ev) notFound();
  return (
    <div>
      <NavBar title="编辑基础信息" />
      <EventBasicForm
        eventId={ev.id}
        initial={{
          title: ev.title,
          cover: ev.cover,
          sport: ev.sport,
          mode: ev.mode,
          realnameMode: ev.realnameMode,
          province: ev.province ?? "",
          city: ev.city ?? "",
          district: ev.district ?? "",
          venue: ev.venue ?? "",
          address: ev.address ?? "",
          lat: ev.lat ?? "",
          lng: ev.lng ?? "",
          startAt: ev.startAt?.toISOString() ?? null,
          endAt: ev.endAt?.toISOString() ?? null,
          regStartAt: ev.regStartAt?.toISOString() ?? null,
          regEndAt: ev.regEndAt?.toISOString() ?? null,
        }}
      />
    </div>
  );
}
