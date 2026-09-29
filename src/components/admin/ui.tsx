import Link from "next/link";
import type { ReactNode } from "react";
import { cn } from "../ui";

export function Panel({ title, extra, children, className }: { title?: ReactNode; extra?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={cn("rounded-2xl bg-white shadow-sm ring-1 ring-gray-100", className)}>
      {title && (
        <div className="flex items-center gap-3 border-b border-gray-100 px-5 py-3.5">
          <h2 className="font-semibold">{title}</h2>
          <div className="ml-auto">{extra}</div>
        </div>
      )}
      <div className="p-5">{children}</div>
    </section>
  );
}

export function Kpi({ label, value, sub, tone = "brand" }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "brand" | "blue" | "green" | "orange" | "violet" }) {
  const bar = { brand: "bg-brand-500", blue: "bg-sky-500", green: "bg-emerald-500", orange: "bg-orange-400", violet: "bg-violet-500" }[tone];
  return (
    <div className="relative overflow-hidden rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
      <span className={cn("absolute top-0 left-0 h-full w-1", bar)} />
      <p className="text-[13px] text-muted">{label}</p>
      <p className="mt-1 text-[26px] font-bold tabular-nums">{value}</p>
      {sub && <p className="mt-1 text-xs text-muted">{sub}</p>}
    </div>
  );
}

export function FilterTabs({ items, value }: { items: { value: string; label: string; href: string; count?: number }[]; value: string }) {
  return (
    <div className="mb-4 flex flex-wrap gap-2">
      {items.map((i) => (
        <Link key={i.value} href={i.href} className={cn("rounded-full px-4 py-1.5 text-[13px]", i.value === value ? "bg-brand-500 text-white" : "bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-50")}>
          {i.label}
          {i.count != null && <span className="ml-1 opacity-80">({i.count})</span>}
        </Link>
      ))}
    </div>
  );
}

export function Table({ head, children, empty }: { head: ReactNode[]; children: ReactNode; empty?: boolean }) {
  return (
    <div className="overflow-x-auto rounded-2xl bg-white shadow-sm ring-1 ring-gray-100">
      <table className="w-full min-w-[860px] text-left text-[13px]">
        <thead className="bg-gray-50 text-xs text-muted">
          <tr>
            {head.map((h, i) => (
              <th key={i} className="px-4 py-3 font-medium whitespace-nowrap">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">{children}</tbody>
      </table>
      {empty && <p className="py-12 text-center text-sm text-muted">暂无数据</p>}
    </div>
  );
}

export function Td({ children, className }: { children?: ReactNode; className?: string }) {
  return <td className={cn("px-4 py-3 align-middle", className)}>{children}</td>;
}

export function SearchForm({ action, placeholder, defaultValue, hidden }: { action: string; placeholder: string; defaultValue?: string; hidden?: Record<string, string | undefined> }) {
  return (
    <form action={action} className="mb-4 flex max-w-md gap-2">
      {Object.entries(hidden ?? {}).map(([k, v]) => (v ? <input key={k} type="hidden" name={k} value={v} /> : null))}
      <input name="q" defaultValue={defaultValue} placeholder={placeholder} className="h-10 flex-1 rounded-lg border border-gray-200 bg-white px-3 text-sm focus:border-brand-400" />
      <button className="h-10 rounded-lg bg-brand-500 px-5 text-sm text-white">搜索</button>
    </form>
  );
}
