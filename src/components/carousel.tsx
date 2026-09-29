"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cn } from "./ui";

export function Carousel({ slides, className, aspect = "aspect-[790/312]" }: { slides: { id: number | string; image: string; link?: string | null; title: string }[]; className?: string; aspect?: string }) {
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (slides.length < 2) return;
    const t = setInterval(() => {
      const el = ref.current;
      if (!el) return;
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % slides.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    }, 4000);
    return () => clearInterval(t);
  }, [slides.length]);
  return (
    <div className={cn("relative overflow-hidden rounded-card", className)}>
      <div
        ref={ref}
        className="no-scrollbar flex snap-x snap-mandatory overflow-x-auto"
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
      >
        {slides.map((s) => (
          <Link key={s.id} href={s.link || "#"} className={cn("relative w-full shrink-0 snap-center", aspect)}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={s.image} alt={s.title} className="h-full w-full object-cover" />
          </Link>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="absolute bottom-2 left-1/2 flex -translate-x-1/2 gap-1">
          {slides.map((s, j) => (
            <span key={s.id} className={cn("h-1.5 rounded-full bg-white transition-all", j === i ? "w-4" : "w-1.5 opacity-60")} />
          ))}
        </div>
      )}
    </div>
  );
}

export function SwitchList({ tabs }: { tabs: { key: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.key);
  return (
    <div>
      <div className="mb-3 flex gap-6">
        {tabs.map((t) => (
          <button key={t.key} onClick={() => setActive(t.key)} className={cn("relative pb-1.5 text-[16px]", t.key === active ? "font-bold" : "text-gray-500")}>
            {t.label}
            {t.key === active && <span className="absolute bottom-0 left-1/2 h-[3px] w-5 -translate-x-1/2 rounded-full bg-brand-500" />}
          </button>
        ))}
      </div>
      {tabs.find((t) => t.key === active)?.content}
    </div>
  );
}
