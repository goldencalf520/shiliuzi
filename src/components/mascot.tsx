import { useId } from "react";

type Mood = "happy" | "sad" | "wink" | "cheer";

/** 石榴籽 IP mascot — a lightweight vector stand-in for the prototype's 3D character. */
export function Mascot({ size = 96, mood = "happy", className = "" }: { size?: number; mood?: Mood; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" className={className} aria-hidden>
      <defs>
        <radialGradient id={`b${id}`} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#ff6b6b" />
          <stop offset="60%" stopColor="#f0283a" />
          <stop offset="100%" stopColor="#c8101f" />
        </radialGradient>
        <linearGradient id={`h${id}`} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0%" stopColor="#4d9bff" />
          <stop offset="100%" stopColor="#1f63e0" />
        </linearGradient>
      </defs>
      {/* crown (pomegranate calyx) */}
      <path d="M40 34 L44 14 L52 26 L60 8 L68 26 L76 14 L80 34 Z" fill="#e0192c" stroke="#b50f1f" strokeWidth="1.5" strokeLinejoin="round" />
      {/* body */}
      <circle cx="60" cy="70" r="42" fill={`url(#b${id})`} />
      <ellipse cx="44" cy="46" rx="12" ry="6" fill="#fff" opacity="0.25" transform="rotate(-25 44 46)" />
      {/* headband */}
      <path d="M19 58 C 35 44, 85 44, 101 58 L 100 66 C 84 53, 36 53, 20 66 Z" fill={`url(#h${id})`} />
      <path d="M22 60 C 38 49, 82 49, 98 60" stroke="#fff" strokeWidth="2" fill="none" opacity="0.9" />
      <path d="M100 60 l10 -8 l-2 10 z M100 64 l12 2 l-10 5 z" fill="#2f7cf6" />
      {/* eyes */}
      {mood === "wink" ? (
        <path d="M38 76 q8 -7 16 0" stroke="#1d1d1d" strokeWidth="3.5" fill="none" strokeLinecap="round" />
      ) : (
        <g>
          <ellipse cx="46" cy="76" rx="9" ry="11" fill="#fff" />
          <circle cx={mood === "sad" ? 46 : 47} cy={mood === "sad" ? 79 : 77} r="6.5" fill="#1d1d1d" />
          <circle cx="49" cy="74" r="2.2" fill="#fff" />
        </g>
      )}
      <ellipse cx="74" cy="76" rx="9" ry="11" fill="#fff" />
      <circle cx={mood === "sad" ? 74 : 73} cy={mood === "sad" ? 79 : 77} r="6.5" fill="#1d1d1d" />
      <circle cx="75.5" cy="74" r="2.2" fill="#fff" />
      {mood === "sad" && (
        <g stroke="#1d1d1d" strokeWidth="2.5" strokeLinecap="round">
          <path d="M38 62 l10 3" />
          <path d="M82 62 l-10 3" />
        </g>
      )}
      {/* blush */}
      <ellipse cx="34" cy="90" rx="7" ry="4" fill="#ff9aa8" opacity="0.8" />
      <ellipse cx="86" cy="90" rx="7" ry="4" fill="#ff9aa8" opacity="0.8" />
      {/* nose + mouth */}
      <circle cx="60" cy="87" r="2" fill="#ff8a8a" />
      {mood === "sad" ? (
        <path d="M53 99 q7 -6 14 0" stroke="#1d1d1d" strokeWidth="3" fill="none" strokeLinecap="round" />
      ) : mood === "cheer" ? (
        <path d="M51 94 q9 12 18 0 z" fill="#7a1020" stroke="#1d1d1d" strokeWidth="2" strokeLinejoin="round" />
      ) : (
        <path d="M52 95 q8 8 16 0" stroke="#1d1d1d" strokeWidth="3" fill="none" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** "爱我石榴籽" wordmark */
export function Logo({ className = "", light = false }: { className?: string; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-1.5 ${className}`}>
      <Mascot size={28} />
      <span className={`text-[17px] font-black italic tracking-tight ${light ? "text-white" : "text-brand-gradient"}`}>爱我石榴籽</span>
    </span>
  );
}
