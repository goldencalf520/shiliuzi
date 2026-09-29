"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ChevronDown, Search, X } from "lucide-react";
import { Sheet } from "./client";
import { cn } from "./ui";

export interface FilterDef {
  key: string;
  label: string;
  icon: ReactNode;
  iconBg: string;
  options: { value: string; label: string }[];
}

/** 2×3 filter grid (赛事列表) — each cell opens a bottom sheet and writes the choice to the URL. */
export function FilterGrid({ filters }: { filters: FilterDef[] }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState<FilterDef | null>(null);
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
    setOpen(null);
  };
  return (
    <>
      <div className="grid grid-cols-3 gap-y-3 rounded-card bg-white p-3 shadow-card">
        {filters.map((f, i) => {
          const cur = sp.get(f.key);
          const label = f.options.find((o) => o.value === cur)?.label;
          return (
            <button key={f.key} onClick={() => setOpen(f)} className={cn("flex items-center gap-2 px-2 text-left", i % 3 !== 2 && "border-r border-line")}>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-semibold">{f.label}</div>
                <div className={cn("mt-0.5 flex items-center gap-0.5 truncate text-xs", label ? "text-brand-500" : "text-muted")}>
                  <span className="truncate">{label ?? "全部"}</span>
                  <ChevronDown size={12} className="shrink-0" />
                </div>
              </div>
              <span className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", f.iconBg)}>{f.icon}</span>
            </button>
          );
        })}
      </div>
      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? `选择${open.label}` : ""}>
        {open && (
          <div className="grid grid-cols-3 gap-2 pb-4">
            {[{ value: "", label: "全部" }, ...open.options].map((o) => {
              const on = (sp.get(open.key) ?? "") === o.value;
              return (
                <button
                  key={o.value}
                  onClick={() => set(open.key, o.value)}
                  className={cn("h-10 rounded-xl border text-[13px]", on ? "border-brand-400 bg-brand-50 font-semibold text-brand-600" : "border-gray-200 text-gray-700")}
                >
                  {o.label}
                </button>
              );
            })}
          </div>
        )}
      </Sheet>
    </>
  );
}

/** Search box that writes `q` into the URL */
export function SearchBox({ placeholder, autoFocus, param = "q" }: { placeholder: string; autoFocus?: boolean; param?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const [v, setV] = useState(sp.get(param) ?? "");
  const submit = (value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value.trim()) next.set(param, value.trim());
    else next.delete(param);
    next.delete("focus");
    router.replace(`${pathname}?${next.toString()}`, { scroll: false });
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(v);
      }}
      className="flex h-10 items-center gap-2 rounded-full bg-white px-4 shadow-card"
    >
      <Search size={17} className="text-gray-400" />
      <input autoFocus={autoFocus} value={v} onChange={(e) => setV(e.target.value)} placeholder={placeholder} enterKeyHint="search" className="min-w-0 flex-1 bg-transparent text-[14px] placeholder:text-gray-400" />
      {v && (
        <button
          type="button"
          onClick={() => {
            setV("");
            submit("");
          }}
          className="text-gray-400"
        >
          <X size={16} />
        </button>
      )}
    </form>
  );
}

/** Row of pill filters bound to a URL param */
export function PillFilter({ param, options, className }: { param: string; options: { value: string; label: string }[]; className?: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const sp = useSearchParams();
  const cur = sp.get(param) ?? "";
  return (
    <div className={cn("no-scrollbar flex gap-2 overflow-x-auto", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => {
            const next = new URLSearchParams(sp.toString());
            if (o.value) next.set(param, o.value);
            else next.delete(param);
            router.replace(`${pathname}?${next.toString()}`, { scroll: false });
          }}
          className={cn("h-8 shrink-0 rounded-full px-3.5 text-[13px]", cur === o.value ? "bg-brand-gradient font-medium text-white" : "bg-white text-gray-600")}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
