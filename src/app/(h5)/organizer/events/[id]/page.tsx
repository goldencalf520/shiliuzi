import { notFound } from "next/navigation";
import { CalendarClock, Camera, Clock, MapPin } from "lucide-react";
import { pageOrg } from "@/server/auth";
import { eventEditorData } from "@/server/services/organizer";
import { listEventTags } from "@/server/services/events";
import { ApiError } from "@/server/errors";
import { NavBar } from "@/components/client";
import { DeleteDraftButton, EventEditorSections } from "@/components/event-editor";
import { Mascot } from "@/components/mascot";
import { Badge, Img } from "@/components/ui";
import { EVENT_STATUS, type EventStatus } from "@/shared/constants";
import { fmt } from "@/shared/format";

export const metadata = { title: "赛事编辑" };

export default async function EventEditorPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const { org } = await pageOrg("organizer", `/organizer/events/${id}`);
  let d;
  try {
    d = await eventEditorData(org.id, id);
  } catch (e) {
    if (e instanceof ApiError) notFound();
    throw e;
  }
  const tags = await listEventTags();
  const ev = d.event;
  const tone = ev.status === "published" ? "green" : ev.status === "pending" ? "blue" : ev.status === "rejected" ? "brand" : "orange";
  return (
    <div className="pb-28">
      <NavBar title="赛事编辑" backHref="/organizer/events" />
      <div className="space-y-3 px-3 pt-2">
        <div className="relative flex gap-3 overflow-hidden rounded-card bg-white p-3 shadow-card">
          <div className="relative h-[110px] w-[110px] shrink-0 overflow-hidden rounded-xl">
            <Img src={ev.cover} className="h-full w-full" />
            <span className="absolute inset-x-0 bottom-0 flex items-center justify-center gap-1 bg-black/50 py-1 text-[11px] text-white">
              <Camera size={12} /> 封面
            </span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="line-clamp-2 pr-8 text-[16px] font-bold">{ev.title}</p>
            <Badge tone={tone} className="mt-1">
              {EVENT_STATUS[ev.status as EventStatus]}
            </Badge>
            <p className="mt-1.5 flex items-center gap-1 text-xs text-muted">
              <Clock size={12} /> {ev.startAt ? fmt(ev.startAt, "YYYY-MM-DD HH:mm") : "未设置"}
            </p>
            <p className="flex items-center gap-1 truncate text-xs text-muted">
              <MapPin size={12} /> {ev.city} {ev.venue ?? ev.address}
            </p>
            <p className="flex items-center gap-1 text-xs text-muted">
              <CalendarClock size={12} /> 报名 {fmt(ev.regStartAt, "MM-DD HH:mm")} - {fmt(ev.regEndAt, "MM-DD HH:mm")}
            </p>
          </div>
          <Mascot size={48} className="absolute top-2 right-2" />
        </div>
        {ev.status === "rejected" && ev.rejectReason && <p className="rounded-xl bg-red-50 p-3 text-[13px] text-red-500">平台驳回原因：{ev.rejectReason}（修改后可重新提交）</p>}
        {ev.status === "pending" && <p className="rounded-xl bg-blue-50 p-3 text-[13px] text-blue-600">赛事正在审核中，审核期间不可编辑。可撤回审核后修改。</p>}
        <EventEditorSections
          eventId={ev.id}
          status={ev.status}
          editable={ev.status !== "pending"}
          basicSummary={[ev.province, ev.city, ev.district, ev.venue ?? ev.address].filter(Boolean).join(" · ") || "未填写"}
          detailDone={d.completeness.find((c) => c.key === "detail")!.done}
          completeness={d.completeness}
          ready={d.ready}
          tags={ev.tags}
          tagOptions={tags.map((t) => t.name)}
          types={d.types.map((t) => ({
            id: t.id,
            name: t.name,
            kind: t.kind,
            mode: t.mode,
            desc: t.desc ?? "",
            price: t.price,
            quota: t.quota,
            stock: t.stock,
            sold: t.sold,
            enabled: t.enabled,
            teamMin: t.teamMin,
            teamMax: t.teamMax,
            needQualification: t.needQualification,
            qualificationReq: t.qualificationReq ?? "",
            agreementEnabled: t.agreementEnabled,
            minAge: t.minAge,
            maxAge: t.maxAge,
            gender: t.gender,
            extraFields: t.extraFields,
            refundRule: t.refundRule,
            settleTrigger: t.settleTrigger,
            settleDays: t.settleDays,
            sort: t.sort,
          }))}
          products={d.products.map(({ link, product }) => ({
            id: link.id,
            spuId: link.spuId,
            skuId: link.skuId,
            commissionRate: link.commissionRate,
            sort: link.sort,
            ruleSnapshot: link.ruleSnapshot ?? "",
            enabled: link.enabled,
            title: product?.title ?? null,
            image: product?.images[0] ?? null,
          }))}
        />
        {(ev.status === "draft" || ev.status === "rejected") && (
          <div className="flex justify-center">
            <DeleteDraftButton eventId={ev.id} />
          </div>
        )}
      </div>
    </div>
  );
}
