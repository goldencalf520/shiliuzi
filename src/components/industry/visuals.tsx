/** 产业平台 · 服务端安全的视觉组件（城市剪影、企业文字 Logo、省份徽标、资质证书缩略图） */
import { Award, BadgeCheck, FileCheck2, ScrollText, ShieldCheck } from "lucide-react";
import type { CompanyCert } from "@/server/db/schema";
import { TAG_TONE } from "@/shared/industry";
import { Badge, cn } from "../ui";

function hashOf(str: string) {
  let h = 2166136261;
  for (const ch of str) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 程序生成的城市夜景剪影（按名称稳定生成，替代城市实景图） */
export function Skyline({ seed, hue = 220, className, water = true }: { seed: string; hue?: number; className?: string; water?: boolean }) {
  const h = hashOf(seed);
  const r = rng(h);
  const id = `sk${h.toString(36)}`;
  const W = 400;
  const H = 220;
  const ground = water ? 176 : H;
  const back: { x: number; w: number; h: number }[] = [];
  const front: { x: number; w: number; h: number; spire?: boolean }[] = [];
  for (let x = -10; x < W; ) {
    const w = 16 + r() * 26;
    back.push({ x, w, h: 40 + r() * 70 });
    x += w + r() * 4;
  }
  for (let x = -6; x < W; ) {
    const w = 14 + r() * 30;
    const tall = r() > 0.82;
    front.push({ x, w, h: tall ? 110 + r() * 50 : 30 + r() * 70, spire: tall && r() > 0.4 });
    x += w + 2 + r() * 6;
  }
  const windows: { x: number; y: number; o: number }[] = [];
  for (const b of front) {
    for (let wy = ground - b.h + 8; wy < ground - 6; wy += 7) {
      for (let wx = b.x + 3; wx < b.x + b.w - 4; wx += 5) {
        if (r() > 0.62) windows.push({ x: wx, y: wy, o: 0.35 + r() * 0.6 });
      }
    }
  }
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMax slice" className={cn("block", className)} aria-hidden>
      <defs>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 70% 18%)`} />
          <stop offset="0.55" stopColor={`hsl(${hue + 15} 65% 38%)`} />
          <stop offset="0.85" stopColor={`hsl(${(hue + 150) % 360} 70% 70%)`} />
          <stop offset="1" stopColor="hsl(32 95% 72%)" />
        </linearGradient>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={`hsl(${hue} 60% 30%)`} />
          <stop offset="1" stopColor={`hsl(${hue} 70% 12%)`} />
        </linearGradient>
      </defs>
      <rect width={W} height={H} fill={`url(#${id}s)`} />
      <circle cx={60 + r() * 280} cy={30 + r() * 30} r={1.2} fill="#fff" opacity={0.7} />
      <circle cx={40 + r() * 320} cy={20 + r() * 40} r={0.9} fill="#fff" opacity={0.6} />
      {back.map((b, i) => (
        <rect key={`b${i}`} x={b.x} y={ground - b.h} width={b.w} height={b.h} fill={`hsl(${hue} 45% 32%)`} opacity={0.75} />
      ))}
      {front.map((b, i) => (
        <g key={`f${i}`}>
          <rect x={b.x} y={ground - b.h} width={b.w} height={b.h} fill={`hsl(${hue} 55% 14%)`} />
          {b.spire && <polygon points={`${b.x + b.w / 2 - 2},${ground - b.h} ${b.x + b.w / 2},${ground - b.h - 26} ${b.x + b.w / 2 + 2},${ground - b.h}`} fill={`hsl(${hue} 55% 14%)`} />}
        </g>
      ))}
      {windows.map((w, i) => (
        <rect key={`w${i}`} x={w.x} y={w.y} width={2.2} height={3} fill="hsl(45 100% 75%)" opacity={w.o} />
      ))}
      {water && (
        <>
          <rect x={0} y={ground} width={W} height={H - ground} fill={`url(#${id}w)`} />
          {Array.from({ length: 14 }, (_, i) => (
            <rect key={`r${i}`} x={r() * W} y={ground + 4 + r() * (H - ground - 8)} width={10 + r() * 40} height={1.2} fill="hsl(45 100% 80%)" opacity={0.25 + r() * 0.35} />
          ))}
        </>
      )}
    </svg>
  );
}

/** 企业文字 Logo（未上传 Logo 图片时使用） */
export function CompanyLogo({ text, color, src, size = 56, className }: { text: string; color: string; src?: string | null; size?: number; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" className={cn("shrink-0 rounded-xl object-contain", className)} style={{ width: size, height: size }} />;
  }
  // Multi-word names wrap onto two lines; size the font so the widest line fits.
  // Approximate rendered width in em: CJK ≈ 1, capitals ≈ 0.72, other Latin ≈ 0.58
  const lines = text.includes(" ") ? text.split(/\s+/).slice(0, 2) : [text];
  const widthEm = (t: string) => [...t].reduce((w, ch) => w + (/[\u4e00-\u9fff]/.test(ch) ? 1 : /[A-Z]/.test(ch) ? 0.72 : 0.58), 0);
  const em = Math.max(...lines.map(widthEm), 1);
  const fontSize = Math.min(size * 0.34, (size * 0.86) / em);
  return (
    <span
      className={cn("inline-flex shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl bg-white text-center leading-none font-black tracking-tight ring-1 ring-gray-100", className)}
      style={{ width: size, height: size, color, fontSize }}
    >
      {lines.map((l) => (
        <span key={l}>{l}</span>
      ))}
    </span>
  );
}

/** 省份徽标（简称） */
export function ProvinceMark({ abbr, hue, size = 44, active }: { abbr: string; hue: number; size?: number; active?: boolean }) {
  return (
    <span
      className="inline-flex shrink-0 items-center justify-center rounded-2xl font-black text-white shadow-sm"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.46,
        backgroundImage: `linear-gradient(135deg, hsl(${hue} 80% 60%), hsl(${(hue + 25) % 360} 75% 45%))`,
        outline: active ? "2px solid #1f63ff" : undefined,
        outlineOffset: 2,
      }}
    >
      {abbr}
    </span>
  );
}

export function CompanyTags({ tags, max = 2, className }: { tags: string[]; max?: number; className?: string }) {
  return (
    <div className={cn("flex flex-wrap gap-1.5", className)}>
      {tags.slice(0, max).map((t) => (
        <Badge key={t} tone={TAG_TONE[t] ?? "blue"} className="rounded px-1.5 py-[3px]">
          {t}
        </Badge>
      ))}
    </div>
  );
}

const CERT_STYLE: Record<CompanyCert["kind"], { icon: typeof Award; frame: string; tint: string }> = {
  license: { icon: ScrollText, frame: "border-amber-300 bg-amber-50/60", tint: "text-red-500" },
  hightech: { icon: Award, frame: "border-yellow-400 bg-gradient-to-b from-yellow-50 to-amber-50", tint: "text-red-500" },
  iso: { icon: ShieldCheck, frame: "border-blue-700 bg-blue-50/60", tint: "text-blue-700" },
  patent: { icon: FileCheck2, frame: "border-gray-300 bg-white", tint: "text-red-500" },
  other: { icon: BadgeCheck, frame: "border-gray-300 bg-white", tint: "text-ind-500" },
};

/** 资质证书缩略图（示意） */
export function CertThumb({ cert, className }: { cert: CompanyCert; className?: string }) {
  const st = CERT_STYLE[cert.kind] ?? CERT_STYLE.other;
  const Icon = st.icon;
  return (
    <div className={cn("flex aspect-[3/4] flex-col items-center justify-center gap-1.5 rounded-md border-2 p-2", st.frame, className)}>
      <Icon size={22} className={st.tint} />
      <span className={cn("text-center text-[9px] leading-tight font-bold", st.tint)}>{cert.name}</span>
      <span className="h-0.5 w-3/4 rounded bg-gray-200" />
      <span className="h-0.5 w-2/3 rounded bg-gray-200" />
      <span className="h-0.5 w-1/2 rounded bg-gray-200" />
    </div>
  );
}

/** 首页头图右侧的产业网络装饰 */
export function NetworkArt({ className }: { className?: string }) {
  const nodes = [
    [60, 70, 3.5],
    [110, 40, 2.5],
    [150, 78, 5],
    [96, 112, 3],
    [178, 128, 2.5],
    [30, 120, 2],
    [140, 150, 2],
    [196, 64, 2.5],
  ] as const;
  const links = [
    [0, 1], [1, 2], [0, 3], [2, 3], [2, 4], [3, 5], [3, 6], [2, 7], [4, 6], [1, 7],
  ];
  return (
    <svg viewBox="0 0 220 180" className={className} aria-hidden>
      <defs>
        <radialGradient id="netglow">
          <stop offset="0" stopColor="#bfe3ff" stopOpacity="0.9" />
          <stop offset="1" stopColor="#bfe3ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="120" cy="150" rx="95" ry="22" fill="none" stroke="#9fd0ff" strokeOpacity="0.35" />
      <ellipse cx="120" cy="150" rx="60" ry="13" fill="none" stroke="#9fd0ff" strokeOpacity="0.45" />
      <path d="M40 60 Q 90 10 170 30 T 210 110 Q 180 160 110 150 T 30 120 Z" fill="#8cc4ff" fillOpacity="0.18" stroke="#c8e6ff" strokeOpacity="0.45" />
      {links.map(([a, b], i) => (
        <line key={i} x1={nodes[a][0]} y1={nodes[a][1]} x2={nodes[b][0]} y2={nodes[b][1]} stroke="#d7eeff" strokeOpacity="0.55" strokeWidth="0.8" />
      ))}
      {nodes.map(([x, y, rad], i) => (
        <g key={i}>
          <circle cx={x} cy={y} r={rad * 3.2} fill="url(#netglow)" />
          <circle cx={x} cy={y} r={rad} fill="#fff" />
        </g>
      ))}
      <circle cx="150" cy="78" r="12" fill="none" stroke="#ffb86b" strokeWidth="1.4" />
    </svg>
  );
}
