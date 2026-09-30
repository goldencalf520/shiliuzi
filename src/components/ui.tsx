/** Server-safe presentational primitives (no hooks). */
import Link from "next/link";
import { clsx, type ClassValue } from "clsx";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Mascot } from "./mascot";
import { yuan } from "@/shared/format";

export const cn = (...v: ClassValue[]) => clsx(v);

export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div className={cn("rounded-card bg-white shadow-card", className)} {...rest}>
      {children}
    </div>
  );
}

export function Section({
  title,
  more,
  moreHref,
  children,
  className,
  extra,
}: {
  title: ReactNode;
  more?: string;
  moreHref?: string;
  children: ReactNode;
  className?: string;
  extra?: ReactNode;
}) {
  return (
    <Card className={cn("p-4", className)}>
      <div className="mb-3 flex items-center justify-between">
        <h3 className="text-[16px] font-bold">{title}</h3>
        {extra}
        {more && moreHref && (
          <Link href={moreHref} className="flex items-center text-xs text-muted">
            {more}
            <ChevronRight size={14} />
          </Link>
        )}
      </div>
      {children}
    </Card>
  );
}

const TONES = {
  brand: "bg-brand-50 text-brand-600 ring-brand-200",
  solid: "bg-brand-500 text-white ring-transparent",
  green: "bg-emerald-50 text-emerald-600 ring-emerald-200",
  orange: "bg-orange-50 text-orange-500 ring-orange-200",
  blue: "bg-blue-50 text-blue-600 ring-blue-200",
  purple: "bg-violet-50 text-violet-600 ring-violet-200",
  gray: "bg-gray-100 text-gray-500 ring-gray-200",
  dark: "bg-black/55 text-white ring-transparent",
} as const;
export type Tone = keyof typeof TONES;

export function Badge({ tone = "brand", children, className, ring = true }: { tone?: Tone; children: ReactNode; className?: string; ring?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-0.5 rounded-md px-1.5 py-0.5 text-[11px] leading-none font-medium whitespace-nowrap",
        ring && "ring-1 ring-inset",
        TONES[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}

export function Price({ cents, className, suffix, size = "md" }: { cents: number; className?: string; suffix?: string; size?: "sm" | "md" | "lg" }) {
  const [int, dec] = yuan(cents).split(".");
  const big = size === "lg" ? "text-[26px]" : size === "md" ? "text-[18px]" : "text-[14px]";
  return (
    <span className={cn("font-bold text-brand-500 tabular-nums", className)}>
      <span className="text-[0.7em]">¥</span>
      <span className={big}>{int}</span>
      {dec !== "00" && <span className="text-[0.75em]">.{dec}</span>}
      {suffix && <span className="ml-0.5 text-[11px] font-normal text-muted">{suffix}</span>}
    </span>
  );
}

/** Image with support for `emoji:🍎` placeholders used by products without photos */
export function Img({ src, alt = "", className }: { src?: string | null; alt?: string; className?: string }) {
  if (!src) {
    return (
      <div className={cn("flex items-center justify-center bg-brand-50", className)}>
        <Mascot size={48} />
      </div>
    );
  }
  if (src.startsWith("emoji:")) {
    return (
      <div className={cn("flex items-center justify-center bg-gradient-to-br from-brand-50 to-orange-50", className)}>
        <span className="text-[44px] leading-none">{src.slice(6)}</span>
      </div>
    );
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={src} alt={alt} className={cn("object-cover", className)} loading="lazy" />;
}

const AVATAR_COLORS = ["bg-rose-400", "bg-orange-400", "bg-amber-400", "bg-emerald-400", "bg-sky-400", "bg-violet-400", "bg-pink-400"];

export function Avatar({ name, src, size = 36, className }: { name?: string | null; src?: string | null; size?: number; className?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" width={size} height={size} className={cn("shrink-0 rounded-full object-cover", className)} style={{ width: size, height: size }} />;
  }
  if (!name) {
    return (
      <span className={cn("inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-50", className)} style={{ width: size, height: size }}>
        <Mascot size={size * 0.95} />
      </span>
    );
  }
  const code = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  return (
    <span
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-bold text-white", AVATAR_COLORS[code % AVATAR_COLORS.length], className)}
      style={{ width: size, height: size, fontSize: size * 0.42 }}
    >
      {[...name][0]}
    </span>
  );
}

export function Empty({
  title = "暂无内容",
  desc,
  action,
  mood = "happy",
  className,
}: {
  title?: string;
  desc?: ReactNode;
  action?: ReactNode;
  mood?: "happy" | "sad" | "wink";
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center px-8 py-12 text-center", className)}>
      <div className="relative">
        <div className="absolute inset-x-0 bottom-0 mx-auto h-4 w-24 rounded-full bg-brand-100/70 blur-md" />
        <Mascot size={112} mood={mood} />
      </div>
      <p className="mt-4 text-[16px] font-bold">{title}</p>
      {desc && <p className="mt-1.5 text-sm leading-relaxed text-muted">{desc}</p>}
      {action && <div className="mt-6 w-full max-w-[260px]">{action}</div>}
    </div>
  );
}

export function Cell({
  icon,
  label,
  value,
  href,
  arrow = !!href,
  className,
  valueClassName,
}: {
  icon?: ReactNode;
  label: ReactNode;
  value?: ReactNode;
  href?: string;
  arrow?: boolean;
  className?: string;
  valueClassName?: string;
}) {
  const inner = (
    <div className={cn("flex min-h-12 items-center gap-3 py-3", className)}>
      {icon && <span className="flex shrink-0 items-center text-muted">{icon}</span>}
      <span className="shrink-0 text-[14px]">{label}</span>
      <span className={cn("ml-auto min-w-0 truncate text-right text-[14px] text-gray-600", valueClassName)}>{value}</span>
      {arrow && <ChevronRight size={16} className="shrink-0 text-gray-300" />}
    </div>
  );
  return href ? <Link href={href}>{inner}</Link> : inner;
}

export function Divider({ className }: { className?: string }) {
  return <div className={cn("h-px bg-line", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("skeleton rounded-lg", className)} />;
}

export function Stat({ label, value, sub, className }: { label: ReactNode; value: ReactNode; sub?: ReactNode; className?: string }) {
  return (
    <div className={cn("text-center", className)}>
      <div className="text-[20px] font-bold tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-muted">{label}</div>
      {sub && <div className="mt-1 text-[11px] text-muted">{sub}</div>}
    </div>
  );
}

/** "较昨日 ↑12.5%" */
export function Delta({ now, prev, pct = false }: { now: number; prev: number; pct?: boolean }) {
  const diff = now - prev;
  const up = diff >= 0;
  const text = pct ? (prev === 0 ? (now > 0 ? "100%" : "0%") : `${Math.abs((diff / prev) * 100).toFixed(1)}%`) : String(Math.abs(diff));
  return <span className={up ? "text-brand-500" : "text-emerald-500"}>{up ? "↑" : "↓"} {text}</span>;
}

export function LinkButton({
  href,
  children,
  variant = "primary",
  className,
  size = "md",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "outline" | "ghost" | "white";
  className?: string;
  size?: "sm" | "md" | "lg";
}) {
  return (
    <Link href={href} className={cn(btnClass(variant, size), className)}>
      {children}
    </Link>
  );
}

export function btnClass(variant: "primary" | "outline" | "ghost" | "white" | "blue" | "green" | "danger" | "ind" = "primary", size: "xs" | "sm" | "md" | "lg" = "md") {
  return cn(
    "inline-flex items-center justify-center gap-1.5 rounded-full font-medium transition active:scale-[0.98] disabled:opacity-50 disabled:active:scale-100",
    size === "xs" && "h-7 px-3 text-xs",
    size === "sm" && "h-8 px-3.5 text-[13px]",
    size === "md" && "h-10 px-5 text-[14px]",
    size === "lg" && "h-12 px-6 text-[16px] font-semibold",
    variant === "primary" && "bg-brand-gradient text-white shadow-float",
    variant === "outline" && "border border-brand-400 bg-white text-brand-500",
    variant === "ghost" && "border border-gray-200 bg-white text-gray-700",
    variant === "white" && "bg-white text-brand-500",
    variant === "blue" && "bg-sky-gradient text-white shadow-[0_8px_20px_rgba(6,132,246,0.25)]",
    variant === "green" && "border border-emerald-500 bg-white text-emerald-600",
    variant === "danger" && "border border-red-400 bg-white text-red-500",
    variant === "ind" && "bg-ind-gradient text-white shadow-[0_8px_20px_rgba(31,99,255,0.28)]",
  );
}
