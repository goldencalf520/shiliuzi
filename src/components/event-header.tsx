import { CalendarClock, MapPin, ShieldCheck } from "lucide-react";
import type { Event } from "@/server/db/schema";
import { Img, Badge } from "./ui";
import { fmtRange, fmt } from "@/shared/format";

/** Pink header card used across the booking flow */
export function EventHeaderCard({ ev, children, showReg = false }: { ev: Event; children?: React.ReactNode; showReg?: boolean }) {
  return (
    <div className="bg-gradient-to-b from-brand-500 via-brand-400 to-page px-3 pt-2 pb-1">
      <div className="rounded-card bg-white p-3 shadow-card">
        <div className="flex gap-3">
          <Img src={ev.cover} className="h-[84px] w-[84px] shrink-0 rounded-xl" />
          <div className="min-w-0 flex-1 space-y-1">
            <h2 className="line-clamp-2 text-[15px] leading-snug font-bold">{ev.title}</h2>
            {showReg ? (
              <p className="flex items-center gap-1 text-xs text-muted">
                <CalendarClock size={12} /> 报名 {fmt(ev.regStartAt, "MM.DD HH:mm")} - {fmt(ev.regEndAt, "MM.DD HH:mm")}
              </p>
            ) : (
              <p className="flex items-center gap-1 text-xs text-muted">
                <CalendarClock size={12} /> {fmtRange(ev.startAt, ev.endAt)}
              </p>
            )}
            <p className="flex items-center gap-1 truncate text-xs text-muted">
              <MapPin size={12} className="shrink-0" /> {ev.city?.replace("市", "")} · {ev.venue}
            </p>
            {ev.realnameMode !== "none" && (
              <Badge tone="brand">
                <ShieldCheck size={11} /> 报名需实名认证
              </Badge>
            )}
          </div>
        </div>
        {children}
      </div>
    </div>
  );
}
