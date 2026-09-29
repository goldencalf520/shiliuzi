import Link from "next/link";
import { CalendarDays, ChevronRight, Clock, MapPin } from "lucide-react";
import { Badge, Img, Price, cn } from "./ui";
import { EVENT_PHASES, SPORTS, type EventPhase, type Sport } from "@/shared/constants";
import { PHASE_TONE } from "@/shared/event";
import { fmt, compactNum } from "@/shared/format";
import type { EventCard as Card } from "@/server/services/events";

export function PhaseBadge({ phase, mode, className, solid }: { phase: EventPhase; mode?: string; className?: string; solid?: boolean }) {
  const label = phase === "registering" && mode === "watch" ? "售票中" : EVENT_PHASES[phase];
  if (solid) {
    const bg =
      PHASE_TONE[phase] === "brand"
        ? "bg-brand-500"
        : PHASE_TONE[phase] === "orange"
          ? "bg-orange-400"
          : PHASE_TONE[phase] === "purple"
            ? "bg-violet-500"
            : PHASE_TONE[phase] === "green"
              ? "bg-emerald-500"
              : "bg-gray-500/80";
    return <span className={cn("rounded-br-lg rounded-tl-[inherit] px-2 py-1 text-[11px] leading-none font-medium text-white", bg, className)}>{label}</span>;
  }
  return (
    <Badge tone={PHASE_TONE[phase]} className={className}>
      {label}
    </Badge>
  );
}

function soldText(e: Card) {
  if (e.phase === "ended") return `${compactNum(e.sold)} 人参加`;
  return e.mode === "watch" ? `${compactNum(e.sold)} 人购票` : `${compactNum(e.sold)} 人已报名`;
}

/** Large poster card (赛事列表) */
export function EventPoster({ e }: { e: Card }) {
  return (
    <Link href={`/events/${e.id}`} className="block overflow-hidden rounded-card bg-white shadow-card">
      <div className="relative aspect-[790/290] overflow-hidden">
        <Img src={e.cover} alt={e.title} className="h-full w-full" />
        <PhaseBadge phase={e.phase} mode={e.mode} solid className="absolute top-0 left-0" />
      </div>
      <div className="p-3.5">
        <div className="flex items-center gap-2">
          <h3 className="truncate text-[16px] font-bold">{e.title}</h3>
          <div className="flex shrink-0 gap-1">
            {e.tags.slice(0, 2).map((t) => (
              <Badge key={t} tone={t.includes("3") ? "purple" : "brand"}>
                {t}
              </Badge>
            ))}
          </div>
          <div className="ml-auto shrink-0">{e.minPrice !== null && e.phase !== "ended" ? <Price cents={e.minPrice} suffix="起" /> : <span className="text-sm text-muted">已结束</span>}</div>
        </div>
        <div className="mt-2 flex items-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1">
            <MapPin size={13} />
            {e.city?.replace("市", "市 · ")}
            {e.district}
          </span>
          <span className="flex items-center gap-1">
            <CalendarDays size={13} />
            {fmt(e.startAt, "YYYY.MM.DD W")}
          </span>
          <span className="ml-auto">{soldText(e)}</span>
        </div>
      </div>
    </Link>
  );
}

/** Compact row with thumbnail (附近赛事 / 列表) */
export function EventRow({ e, distance }: { e: Card; distance?: string }) {
  return (
    <Link href={`/events/${e.id}`} className="flex gap-3 rounded-card bg-white p-2.5 shadow-card">
      <div className="relative h-[84px] w-[118px] shrink-0 overflow-hidden rounded-xl">
        <Img src={e.cover} alt={e.title} className="h-full w-full" />
        <PhaseBadge phase={e.phase} mode={e.mode} solid className="absolute top-0 left-0 rounded-tl-xl" />
        {distance && <span className="absolute bottom-1 left-1 rounded-full bg-black/50 px-1.5 py-0.5 text-[10px] text-white">{distance}</span>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col">
        <h3 className="line-clamp-1 text-[15px] font-semibold">{e.title}</h3>
        <div className="mt-1 flex gap-1">
          <Badge tone="blue">{SPORTS[e.sport as Sport] ?? e.sport}</Badge>
          {e.tags.slice(0, 2).map((t) => (
            <Badge key={t} tone="brand">
              {t}
            </Badge>
          ))}
        </div>
        <p className="mt-1 flex items-center gap-1 truncate text-xs text-muted">
          <MapPin size={12} className="shrink-0" />
          {e.district} · {e.venue}
        </p>
        <div className="mt-auto flex items-end justify-between">
          <span className="flex items-center gap-1 text-xs text-muted">
            <Clock size={12} />
            {fmt(e.startAt, "MM.DD W HH:mm")}
          </span>
          {e.minPrice !== null && e.phase !== "ended" ? <Price cents={e.minPrice} size="sm" suffix="起" /> : <span className="text-xs text-muted">{soldText(e)}</span>}
        </div>
      </div>
      <ChevronRight size={16} className="self-center text-gray-300" />
    </Link>
  );
}

/** Small vertical card (精选推荐 horizontal list) */
export function EventMini({ e }: { e: Card }) {
  return (
    <Link href={`/events/${e.id}`} className="block w-[158px] shrink-0 overflow-hidden rounded-xl bg-white ring-1 ring-line">
      <div className="relative h-[108px] overflow-hidden">
        <Img src={e.cover} alt={e.title} className="h-full w-full" />
        <PhaseBadge phase={e.phase} mode={e.mode} solid className="absolute top-0 left-0" />
      </div>
      <div className="p-2">
        <h4 className="line-clamp-2 h-9 text-[13px] leading-[18px] font-semibold">{e.title}</h4>
        <p className="mt-1 truncate text-[11px] text-muted">
          {e.city?.replace("市", "")} · {e.venue}
        </p>
        <p className="mt-0.5 flex items-center gap-1 text-[11px] text-muted">
          <Clock size={11} />
          {fmt(e.startAt, "MM.DD HH:mm")}
        </p>
        <div className="mt-1.5 flex items-end justify-between">
          {e.minPrice !== null ? <Price cents={e.minPrice} size="sm" suffix="起" /> : <span />}
          <span className="text-[10px] text-muted">{e.phase === "soldout" ? "已售罄" : `${compactNum(e.sold)}人`}</span>
        </div>
      </div>
    </Link>
  );
}
