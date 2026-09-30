import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { listCompanies, listProvinces, searchAll } from "@/server/services/industry";
import { Tabs } from "@/components/client";
import { FilterBar, SearchHeader, SearchSuggest } from "@/components/industry/client";
import { CompanyCard, SectionTitle } from "@/components/industry/cards";
import { ageGroup, industryFilter, scaleGroup, tagFilter } from "@/components/industry/filters";
import { ProvinceMark, Skyline } from "@/components/industry/visuals";
import { Empty } from "@/components/ui";
import { fmtStat } from "@/shared/industry";

export const metadata = { title: "搜索" };

type SP = { q?: string; tab?: string; province?: string; industry?: string; tag?: string; scale?: string; age?: string; focus?: string };
const TABS = [
  { value: "all", label: "全部" },
  { value: "company", label: "企业" },
  { value: "region", label: "地区" },
  { value: "industry", label: "产业" },
] as const;
const HOT_WORDS = ["新能源", "芯片", "动力电池", "工程机械", "光伏", "生物医药", "深圳", "苏州"];

export default async function SearchPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const q = sp.q?.trim() ?? "";
  const tab = TABS.some((t) => t.value === sp.tab) ? sp.tab! : "all";
  const provinceId = Number(sp.province) || undefined;
  const [provinces, regions, companies] = await Promise.all([
    listProvinces(),
    searchAll(q),
    tab === "all" || tab === "company"
      ? listCompanies({ q, provinceId, industry: sp.industry, tag: sp.tag, scale: sp.scale, age: sp.age, limit: 50 })
      : Promise.resolve({ rows: [], total: 0 }),
  ]);
  const href = (t: string) => {
    const n = new URLSearchParams(Object.entries({ ...sp, tab: t, focus: undefined }).filter(([, v]) => v) as [string, string][]);
    return `/industry/search?${n}`;
  };
  const regionCount = regions.provinces.length + regions.cities.length;
  // A place-name hit (e.g. 深圳) leads the 全部 tab; an industry keyword (e.g. 新能源) leads with companies
  const nameHit = !!q && (regions.provinces.some((p) => p.name.includes(q)) || regions.cities.some((c) => c.city.name.includes(q)));
  const byName = <T,>(list: T[], name: (x: T) => string) => [...list].sort((a, b) => Number(name(b).includes(q)) - Number(name(a).includes(q)));

  const regionList = (limit = Infinity) => {
    const provs = byName(regions.provinces, (p) => p.name).slice(0, limit);
    const cities = byName(regions.cities, (c) => c.city.name).slice(0, Math.max(0, limit - provs.length));
    return (
    <div className="divide-y divide-line rounded-2xl bg-white px-3.5 shadow-card">
      {provs.map((p) => (
        <Link key={`p${p.id}`} href={`/industry/provinces/${p.code}`} className="flex items-center gap-3 py-3">
          <ProvinceMark abbr={p.abbr} hue={p.hue} size={40} />
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">{p.name}</p>
            <p className="truncate text-xs text-gray-500">{p.industries.slice(0, 3).join(" / ")}</p>
          </div>
          <span className="text-xs text-gray-500">重点企业 {fmtStat(p.companyStat)}</span>
          <ChevronRight size={16} className="text-gray-300" />
        </Link>
      ))}
      {cities.map(({ city, provinceName }) => (
        <Link key={`c${city.id}`} href={`/industry/cities/${city.id}`} className="flex items-center gap-3 py-3">
          <span className="h-10 w-10 shrink-0 overflow-hidden rounded-lg">
            <Skyline seed={city.name} hue={city.hue} className="h-full w-full" water={false} />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-[15px] font-bold">
              {city.name} <span className="text-xs font-normal text-muted">{provinceName}</span>
            </p>
            <p className="truncate text-xs text-gray-500">{city.industries.join(" / ")}</p>
          </div>
          <span className="text-xs text-gray-500">核心企业 {fmtStat(city.coreStat)}</span>
          <ChevronRight size={16} className="text-gray-300" />
        </Link>
      ))}
    </div>
    );
  };

  const industryList = (limit?: number) => (
    <div className="grid grid-cols-2 gap-2.5">
      {regions.industries.slice(0, limit).map((i) => (
        <Link key={i.name} href={`/industry/search?tab=company&industry=${encodeURIComponent(i.name)}`} className="rounded-2xl bg-white p-3 shadow-card">
          <p className="text-[15px] font-bold">{i.name}</p>
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-gray-500">{i.desc}</p>
          <p className="mt-2 text-xs text-ind-600">
            入驻企业 {i.companies} 家 · 优势省份 {i.provinces.length} 个
          </p>
        </Link>
      ))}
    </div>
  );

  const companyBlock = (
    <>
      <FilterBar
        className="mb-3"
        items={[
          { label: "全部省份", groups: [{ key: "province", options: provinces.map((p) => ({ value: String(p.id), label: p.name })) }] },
          industryFilter(),
          tagFilter("企业类型"),
          { label: "更多筛选", groups: [scaleGroup, ageGroup] },
        ]}
      />
      <h2 className="mb-2.5 px-1 text-[16px] font-bold">
        企业 <span className="text-[13px] font-normal text-muted">（{companies.total}）</span>
      </h2>
      {companies.rows.length ? (
        <div className="space-y-2.5">
          {companies.rows.map((row) => (
            <CompanyCard key={row.company.id} row={row} variant="search" />
          ))}
        </div>
      ) : (
        <Empty title="没有找到相关企业" desc="换个关键词或筛选条件试试" className="rounded-2xl bg-white py-8" />
      )}
    </>
  );

  const regionSection = regionCount > 0 && (
    <section>
      <SectionTitle title="地区" sub={`（${regionCount}）`} more={regionCount > 3 ? "查看全部" : undefined} href={href("region")} className="px-1" />
      {regionList(3)}
    </section>
  );

  return (
    <div className="min-h-dvh bg-page pb-10">
      <div className="sticky top-0 z-30 bg-white">
        <SearchHeader q={q} autoFocus={sp.focus === "1"} />
        <Tabs tone="ind" value={tab} items={TABS.map((t) => ({ value: t.value, label: t.label, href: href(t.value) }))} className="justify-around border-b border-line" />
      </div>

      <div className="space-y-4 px-3 pt-3">
        {!q && tab === "all" && (
          <section className="rounded-2xl bg-white p-3.5 shadow-card">
            <SectionTitle title="热门搜索" />
            <SearchSuggest words={HOT_WORDS} />
          </section>
        )}

        {tab === "all" && nameHit && regionSection}
        {(tab === "all" || tab === "company") && <section>{companyBlock}</section>}
        {tab === "all" && q && !nameHit && regionSection}
        {tab === "all" && q && regions.industries.length > 0 && (
          <section>
            <SectionTitle title="产业" sub={`（${regions.industries.length}）`} more={regions.industries.length > 2 ? "查看全部" : undefined} href={href("industry")} className="px-1" />
            {industryList(2)}
          </section>
        )}

        {tab === "region" &&
          (regionCount ? regionList() : <Empty title={q ? "没有找到相关地区" : "输入省份或城市名称搜索"} className="rounded-2xl bg-white py-8" />)}
        {tab === "industry" && (regions.industries.length ? industryList() : <Empty title="没有找到相关产业" className="rounded-2xl bg-white py-8" />)}
      </div>
    </div>
  );
}
