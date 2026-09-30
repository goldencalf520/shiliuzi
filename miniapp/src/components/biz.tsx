/** Domain components shared across mini program pages (ported from the web app's components). */
import { Image, Text, View } from "@tarojs/components";
import { Badge, Icon, Img, Price, cn } from "./ui";
import { go } from "@/lib/nav";
import { svgDataUri } from "@/lib/base64";
import { EVENT_PHASES, SPORTS, type EventPhase, type Sport } from "@shared/constants";
import { PHASE_TONE } from "@shared/event";
import { compactNum, fmt, yuanShort } from "@shared/format";
import type { EventCard, Product } from "@/lib/types";

export const eventUrl = (id: number) => `/package-event/pages/detail/index?id=${id}`;

export function PhaseBadge({ phase, mode, solid, className }: { phase: EventPhase; mode?: string; solid?: boolean; className?: string }) {
  const label = phase === "registering" && mode === "watch" ? "售票中" : EVENT_PHASES[phase];
  if (solid) {
    const t = PHASE_TONE[phase];
    const bg = t === "brand" ? "bg-brand-500" : t === "orange" ? "bg-orange-400" : t === "purple" ? "bg-violet-500" : t === "green" ? "bg-emerald-500" : "bg-gray-500";
    return <Text className={cn("rounded-br-lg px-2 py-1 text-[11px] leading-none text-white", bg, className)}>{label}</Text>;
  }
  return (
    <Badge tone={PHASE_TONE[phase]} className={className}>
      {label}
    </Badge>
  );
}

const soldText = (e: EventCard) => (e.phase === "ended" ? `${compactNum(e.sold)} 人参加` : e.mode === "watch" ? `${compactNum(e.sold)} 人购票` : `${compactNum(e.sold)} 人已报名`);

/** Large poster card */
export function EventPoster({ e }: { e: EventCard }) {
  return (
    <View className="overflow-hidden rounded-card bg-white shadow-card" onClick={() => go(eventUrl(e.id))}>
      <View className="relative h-[130px]">
        <Img src={e.cover} className="h-full w-full" />
        <PhaseBadge phase={e.phase} mode={e.mode} solid className="absolute top-0 left-0" />
      </View>
      <View className="p-3.5">
        <View className="flex items-center gap-2">
          <Text className="min-w-0 flex-1 truncate text-[16px] font-bold">{e.title}</Text>
          {e.minPrice !== null && e.phase !== "ended" ? <Price cents={e.minPrice} suffix="起" /> : <Text className="text-[13px] text-muted">已结束</Text>}
        </View>
        <View className="mt-1.5 flex gap-1">
          {e.tags.slice(0, 3).map((t) => (
            <Badge key={t} tone={t.includes("3") ? "purple" : "brand"}>
              {t}
            </Badge>
          ))}
        </View>
        <View className="mt-2 flex items-center gap-3 text-[12px] text-muted">
          <Icon name="map-pin" size={13} color="#8a8a93" />
          <Text>
            {e.city?.replace("市", "")} · {e.district}
          </Text>
          <Icon name="calendar-days" size={13} color="#8a8a93" />
          <Text>{fmt(e.startAt, "MM.DD W")}</Text>
          <Text className="ml-auto">{soldText(e)}</Text>
        </View>
      </View>
    </View>
  );
}

/** Compact row with thumbnail */
export function EventRow({ e }: { e: EventCard }) {
  return (
    <View className="flex gap-3 rounded-card bg-white p-2.5 shadow-card" onClick={() => go(eventUrl(e.id))}>
      <View className="relative h-[84px] w-[118px] shrink-0 overflow-hidden rounded-xl">
        <Img src={e.cover} className="h-full w-full" />
        <PhaseBadge phase={e.phase} mode={e.mode} solid className="absolute top-0 left-0" />
      </View>
      <View className="flex min-w-0 flex-1 flex-col">
        <Text className="truncate text-[15px] font-semibold">{e.title}</Text>
        <View className="mt-1 flex gap-1">
          <Badge tone="blue">{SPORTS[e.sport as Sport] ?? e.sport}</Badge>
          {e.tags.slice(0, 2).map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
        </View>
        <View className="mt-1 flex items-center gap-1 truncate text-[12px] text-muted">
          <Icon name="map-pin" size={12} color="#8a8a93" />
          <Text className="truncate">
            {e.district} · {e.venue}
          </Text>
        </View>
        <View className="mt-auto flex items-end justify-between">
          <View className="flex items-center gap-1 text-[12px] text-muted">
            <Icon name="clock" size={12} color="#8a8a93" />
            <Text>{fmt(e.startAt, "MM.DD W HH:mm")}</Text>
          </View>
          {e.minPrice !== null && e.phase !== "ended" ? <Price cents={e.minPrice} size="sm" suffix="起" /> : <Text className="text-[12px] text-muted">{soldText(e)}</Text>}
        </View>
      </View>
    </View>
  );
}

/** Small vertical card for horizontal scrollers */
export function EventMini({ e }: { e: EventCard }) {
  return (
    <View className="inline-block w-[150px] shrink-0 overflow-hidden rounded-xl border border-solid border-line bg-white align-top whitespace-normal" onClick={() => go(eventUrl(e.id))}>
      <View className="relative h-[100px]">
        <Img src={e.cover} className="h-full w-full" />
        <PhaseBadge phase={e.phase} mode={e.mode} solid className="absolute top-0 left-0" />
      </View>
      <View className="p-2">
        <View className="line-clamp-2 h-9 text-[13px] leading-[18px] font-semibold">{e.title}</View>
        <View className="mt-1 truncate text-[11px] text-muted">
          {e.city?.replace("市", "")} · {e.venue}
        </View>
        <View className="mt-1.5 flex items-end justify-between">
          {e.minPrice !== null ? <Price cents={e.minPrice} size="sm" suffix="起" /> : <Text />}
          <Text className="text-[10px] text-muted">{e.phase === "soldout" ? "已售罄" : `${compactNum(e.sold)}人`}</Text>
        </View>
      </View>
    </View>
  );
}

export function ProductCard({ p, className }: { p: Product; className?: string }) {
  return (
    <View className={cn("overflow-hidden rounded-2xl bg-white shadow-card", className)} onClick={() => go(`/package-mall/pages/product/index?id=${p.id}`)}>
      <View className="relative h-[160px]">
        <Img src={p.images[0]} className="h-full w-full" />
        {p.stubDiscount > 0 && <Text className="absolute top-0 left-0 rounded-br-lg bg-brand-500 px-1.5 py-0.5 text-[10px] text-white">票根专享</Text>}
      </View>
      <View className="p-2.5">
        <View className="truncate text-[13px] font-semibold">{p.title}</View>
        {p.subtitle && <View className="truncate text-[11px] text-muted">{p.subtitle}</View>}
        <View className="mt-1 flex items-end justify-between">
          <Price cents={p.price} size="sm" />
          <Text className="text-[10px] text-muted">已售 {compactNum(p.sold)}</Text>
        </View>
        {p.stubDiscount > 0 && <Text className="mt-1 inline-block rounded bg-brand-50 px-1.5 py-0.5 text-[10px] text-brand-500">票根立减 ¥{yuanShort(p.stubDiscount)}</Text>}
      </View>
    </View>
  );
}

/** Area/line chart rendered as an SVG data-URI image (mini programs cannot render inline <svg>). */
export function AreaChart({
  data,
  height = 150,
  width = 320,
  color = "#fc2a74",
  format = (v: number) => String(v),
}: {
  data: { label: string; value: number }[];
  height?: number;
  width?: number;
  color?: string;
  format?: (v: number) => string;
}) {
  const W = width;
  const H = height;
  const pad = { l: 34, r: 10, t: 22, b: 20 };
  const max = Math.max(1, ...data.map((d) => d.value));
  const p = Math.pow(10, Math.floor(Math.log10(max)));
  const n = max / p;
  const nice = (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
  const x = (i: number) => pad.l + (data.length <= 1 ? 0 : (i * (W - pad.l - pad.r)) / (data.length - 1));
  const y = (v: number) => pad.t + (1 - v / nice) * (H - pad.t - pad.b);
  const line = data.map((d, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(d.value).toFixed(1)}`).join(" ");
  const every = Math.max(1, Math.ceil(data.length / 6));
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * 2}" height="${H * 2}" viewBox="0 0 ${W} ${H}">
<defs><linearGradient id="g" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stop-color="${color}" stop-opacity="0.28"/><stop offset="100%" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
${[0, 0.5, 1].map((t) => `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y(nice * t)}" y2="${y(nice * t)}" stroke="#eee" stroke-dasharray="3 3"/><text x="${pad.l - 4}" y="${y(nice * t) + 3}" text-anchor="end" font-size="9" fill="#999">${esc(format(nice * t))}</text>`).join("")}
${data.length ? `<path d="${line} L${x(data.length - 1)},${y(0)} L${x(0)},${y(0)} Z" fill="url(#g)"/><path d="${line}" fill="none" stroke="${color}" stroke-width="2"/>` : ""}
${data.map((d, i) => `<circle cx="${x(i)}" cy="${y(d.value)}" r="2.5" fill="#fff" stroke="${color}" stroke-width="2"/>${i % every === 0 || i === data.length - 1 ? `<text x="${x(i)}" y="${H - 5}" text-anchor="middle" font-size="9" fill="#999">${esc(d.label)}</text>` : ""}`).join("")}
</svg>`;
  return <Image src={svgDataUri(svg)} mode="widthFix" className="block w-full" style={{ height: "auto" }} />;
}

export function BarList({ rows, color = "bg-brand-400", format = (v: number) => String(v) }: { rows: { label: string; value: number; sub?: string }[]; color?: string; format?: (v: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <View>
      {rows.map((r) => (
        <View key={r.label} className="mb-2.5">
          <View className="mb-1 flex justify-between text-[12px]">
            <Text className="truncate">{r.label}</Text>
            <Text className="shrink-0 text-muted">
              {format(r.value)}
              {r.sub && ` · ${r.sub}`}
            </Text>
          </View>
          <View className="h-2 rounded-full bg-gray-100">
            <View className={cn("h-2 rounded-full", color)} style={{ width: `${Math.max(2, (r.value / max) * 100)}%` }} />
          </View>
        </View>
      ))}
    </View>
  );
}

/** Pink gradient header card used across the booking flow */
export function EventHeader({ ev, showReg, children }: { ev: { title: string; cover: string | null; startAt: string | null; endAt: string | null; regStartAt?: string | null; regEndAt?: string | null; city: string | null; venue: string | null; realnameMode: string }; showReg?: boolean; children?: React.ReactNode }) {
  return (
    <View className="bg-gradient-to-b from-brand-500 via-brand-400 to-page px-3 pt-2 pb-1">
      <View className="rounded-card bg-white p-3 shadow-card">
        <View className="flex gap-3">
          <Img src={ev.cover} className="h-[84px] w-[84px] shrink-0 rounded-xl" />
          <View className="min-w-0 flex-1">
            <View className="line-clamp-2 text-[15px] leading-snug font-bold">{ev.title}</View>
            <View className="mt-1 flex items-center gap-1 text-[12px] text-muted">
              <Icon name="calendar-clock" size={12} color="#8a8a93" />
              <Text>{showReg ? `报名 ${fmt(ev.regStartAt, "MM.DD HH:mm")} - ${fmt(ev.regEndAt, "MM.DD HH:mm")}` : `${fmt(ev.startAt, "YYYY.MM.DD")} - ${fmt(ev.endAt, "MM.DD")}`}</Text>
            </View>
            <View className="mt-0.5 flex items-center gap-1 truncate text-[12px] text-muted">
              <Icon name="map-pin" size={12} color="#8a8a93" />
              <Text className="truncate">
                {ev.city?.replace("市", "")} · {ev.venue}
              </Text>
            </View>
            {ev.realnameMode !== "none" && <Badge className="mt-1">报名需实名认证</Badge>}
          </View>
        </View>
        {children}
      </View>
    </View>
  );
}
