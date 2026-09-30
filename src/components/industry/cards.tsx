/** 产业平台 · 列表卡片（服务端安全） */
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { IndCity } from "@/server/db/schema";
import type { CompanyRow } from "@/server/services/industry";
import { fmtEmployees, fmtStat } from "@/shared/industry";
import { cn } from "../ui";
import { CompanyLogo, CompanyTags, Skyline } from "./visuals";

export function SectionTitle({ title, sub, more, href, className }: { title: React.ReactNode; sub?: React.ReactNode; more?: string; href?: string; className?: string }) {
  return (
    <div className={cn("mb-2.5 flex items-center justify-between", className)}>
      <h2 className="text-[16px] font-bold">
        {title}
        {sub && <span className="ml-1 text-[13px] font-normal text-muted">{sub}</span>}
      </h2>
      {more && href && (
        <Link href={href} className="flex items-center text-xs text-muted">
          {more}
          <ChevronRight size={14} />
        </Link>
      )}
    </div>
  );
}

type Variant = "connect" | "leader" | "detail" | "search";

export function CompanyCard({ row, variant = "detail", className }: { row: CompanyRow; variant?: Variant; className?: string }) {
  const c = row.company;
  const href = `/industry/companies/${c.id}`;
  const products = c.products.join(" / ");
  const meta =
    variant === "detail"
      ? [c.foundedYear && `成立 ${c.foundedYear} 年`, c.employees && `员工 ${fmtEmployees(c.employees)}`].filter(Boolean).join(" | ")
      : variant === "search"
        ? [c.foundedYear && `成立 ${c.foundedYear} 年`, c.products.slice(0, 2).join(" / ")].filter(Boolean).join(" | ")
        : null;
  const action =
    variant === "connect" ? (
      <Link href={`/industry/publish?company=${c.id}`} className="flex h-8 shrink-0 items-center rounded-lg border border-ind-200 bg-ind-50 px-3 text-[13px] font-medium text-ind-600">
        立即对接
      </Link>
    ) : variant === "leader" ? (
      <Link href={`/industry/publish?company=${c.id}`} className="flex h-8 shrink-0 items-center rounded-lg bg-ind-500 px-4 text-[13px] font-medium text-white">
        对接
      </Link>
    ) : variant === "detail" ? (
      <Link href={href} className="flex h-8 shrink-0 items-center rounded-lg border border-ind-400 px-3 text-[13px] font-medium text-ind-500">
        查看详情
      </Link>
    ) : null;
  return (
    <div className={cn("flex items-center gap-3 rounded-2xl bg-white p-3 shadow-card", className)}>
      <Link href={href} className="flex min-w-0 flex-1 items-center gap-3">
        <CompanyLogo text={c.logoText} color={c.logoColor} src={c.logo} size={variant === "search" ? 64 : 54} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-[15px] font-bold">{c.name}</p>
          <CompanyTags tags={c.tags} className="mt-1.5" />
          {meta && <p className="mt-1.5 truncate text-xs text-gray-500">{meta}</p>}
          {variant === "search" ? (
            <p className="mt-1 truncate text-xs text-gray-500">
              {row.provinceName}
              {row.cityName && ` / ${row.cityName}`}
            </p>
          ) : (
            <p className="mt-1 truncate text-xs text-gray-500">{products}</p>
          )}
        </div>
      </Link>
      {action}
    </div>
  );
}

export function CityRow({ city, hue, className }: { city: IndCity; hue?: number; className?: string }) {
  return (
    <Link href={`/industry/cities/${city.id}`} className={cn("flex items-center gap-3 py-2.5", className)}>
      <span className="h-11 w-14 shrink-0 overflow-hidden rounded-lg">
        <Skyline seed={city.name} hue={hue ?? city.hue} className="h-full w-full" water={false} />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold">{city.name}</p>
        <p className="mt-0.5 truncate text-xs text-gray-500">{city.industries.join(" / ")}</p>
      </div>
      <span className="shrink-0 text-xs text-gray-500">核心企业 {fmtStat(city.coreStat)}</span>
      <ChevronRight size={16} className="shrink-0 text-gray-300" />
    </Link>
  );
}
