import { notFound } from "next/navigation";
import { pageUser } from "@/server/auth";
import { getEventDetail } from "@/server/services/events";
import { listParticipants } from "@/server/services/users";
import { NavBar } from "@/components/client";
import { EventHeaderCard } from "@/components/event-header";
import { ParticipantPicker } from "@/components/booking";
import { checkEligibility } from "@/shared/event";
import { TICKET_MODES, type TicketMode } from "@/shared/constants";

export const metadata = { title: "选择报名者" };

export default async function ParticipantsPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tt?: string; agreed?: string }> }) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const user = await pageUser(`/events/${id}/participants?tt=${sp.tt}&agreed=${sp.agreed ?? ""}`);
  const d = await getEventDetail(id);
  const tt = d?.types.find((t) => t.id === Number(sp.tt));
  if (!d || !tt) notFound();
  const people = await listParticipants(user.id);
  const at = d.event.startAt ?? new Date();
  const min = tt.mode === "team" ? tt.teamMin : 1;
  const max = tt.mode === "team" ? tt.teamMax : Math.min(10, tt.stock);
  return (
    <div className="pb-28">
      <NavBar title="选择报名者" tone="brand" />
      <EventHeaderCard ev={d.event}>
        <div className="mt-3 grid grid-cols-4 divide-x divide-line rounded-xl bg-brand-50/50 py-2 text-center text-[11px]">
          <div>
            <p className="text-muted">票种</p>
            <p className="truncate px-1 font-semibold">{tt.name}</p>
          </div>
          <div>
            <p className="text-muted">模式</p>
            <p className="font-semibold">{TICKET_MODES[tt.mode as TicketMode]}票</p>
          </div>
          <div>
            <p className="text-muted">人数要求</p>
            <p className="font-semibold">{tt.mode === "team" ? `${tt.teamMin}-${tt.teamMax}人` : `1-${max}人`}</p>
          </div>
          <div>
            <p className="text-muted">年龄要求</p>
            <p className="font-semibold">{tt.minAge != null || tt.maxAge != null ? `${tt.minAge ?? 0}-${tt.maxAge ?? "不限"}岁` : "不限"}</p>
          </div>
        </div>
      </EventHeaderCard>
      <ParticipantPicker
        eventId={d.event.id}
        ticketTypeId={tt.id}
        agreed={sp.agreed === "1"}
        min={min}
        max={max}
        verified={!!user.realName}
        needRealname={d.event.realnameMode === "idcard" || d.event.realnameMode === "face"}
        people={people.map((p) => ({
          id: p.id,
          name: p.name,
          idNoMasked: p.idNoMasked,
          phone: p.phone,
          relation: p.relation,
          isDefault: p.isDefault,
          verifyStatus: p.verifyStatus,
          gender: p.gender,
          ineligible: checkEligibility(tt, p, at),
        }))}
      />
    </div>
  );
}
