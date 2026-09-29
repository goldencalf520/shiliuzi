import { notFound } from "next/navigation";
import { getEventDetail } from "@/server/services/events";
import { NavBar } from "@/components/client";
import { EventHeaderCard } from "@/components/event-header";
import { TicketTypePicker } from "@/components/booking";
import { isPurchasable } from "@/shared/event";

export const metadata = { title: "组别票种" };

export default async function TicketsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tt?: string }> }) {
  const id = Number((await params).id);
  const { tt } = await searchParams;
  const d = Number.isInteger(id) ? await getEventDetail(id) : null;
  if (!d || d.event.status !== "published") notFound();
  return (
    <div className="pb-28">
      <NavBar title="组别票种" tone="brand" />
      <EventHeaderCard ev={d.event} showReg />
      <TicketTypePicker
        eventId={d.event.id}
        purchasable={isPurchasable(d.phase)}
        realname={d.event.realnameMode}
        initial={tt ? Number(tt) : undefined}
        types={d.types.map((t) => ({
          id: t.id,
          name: t.name,
          kind: t.kind,
          mode: t.mode,
          desc: t.desc,
          price: t.price,
          quota: t.quota,
          stock: t.stock,
          teamMin: t.teamMin,
          teamMax: t.teamMax,
          minAge: t.minAge,
          maxAge: t.maxAge,
          gender: t.gender,
          needQualification: t.needQualification,
          agreementEnabled: t.agreementEnabled,
          saleStartAt: t.saleStartAt?.toISOString() ?? null,
          saleEndAt: t.saleEndAt?.toISOString() ?? null,
        }))}
      />
    </div>
  );
}
