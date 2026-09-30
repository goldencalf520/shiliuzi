import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, ChevronLeft, ChevronRight } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { getCity, listCompanies, recordView } from "@/server/services/industry";
import { FavoriteStar, FilterBar } from "@/components/industry/client";
import { CompanyCard } from "@/components/industry/cards";
import { ageGroup, industryFilter, scaleFilter, tagFilter } from "@/components/industry/filters";
import { Skyline } from "@/components/industry/visuals";
import { Empty, cn } from "@/components/ui";

type SP = { industry?: string; tag?: string; scale?: string; age?: string };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const d = await getCity(Number((await params).id));
  return { title: d ? `${d.city.name}产业信息` : "市区产业信息" };
}

export default async function CityPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<SP> }) {
  const [{ id: raw }, sp] = await Promise.all([params, searchParams]);
  const id = Number(raw);
  const user = await getCurrentUser();
  const d = Number.isInteger(id) && id > 0 ? await getCity(id, user?.id) : null;
  if (!d) notFound();
  const { city, province } = d;
  if (user) await recordView(user.id, "city", id);
  const companies = await listCompanies({ cityId: id, industry: sp.industry, tag: sp.tag, scale: sp.scale, age: sp.age, limit: 50 });

  const info = [
    ["主导产业", city.leadIndustry],
    ["特色产业", city.featureIndustry],
    ["产业链位置", city.chainPosition],
    ["产业规模", city.scale],
    ["园区数量", `${city.parkCount} 个`],
    ["重点产品", city.keyProducts],
  ].filter(([, v]) => v);
  const stage = city.chainPosition.startsWith("上游") ? "up" : city.chainPosition.startsWith("下游") ? "down" : "mid";

  return (
    <div className="min-h-dvh bg-page pb-8">
      <header className="sticky top-0 z-30 flex h-12 items-center gap-1 bg-white/95 px-2 backdrop-blur">
        <Link href={`/industry/provinces/${province.code}`} aria-label="返回" className="flex h-8 w-8 items-center justify-center">
          <ChevronLeft size={24} />
        </Link>
        <nav className="flex min-w-0 flex-1 items-center gap-1 text-[16px] font-semibold">
          <Link href={`/industry/provinces/${province.code}`} className="shrink-0">
            {province.name}
          </Link>
          <ChevronRight size={16} className="shrink-0 text-gray-400" />
          <span className="truncate">{city.name}</span>
        </nav>
        <FavoriteStar type="city" id={city.id} initial={d.favorited} />
      </header>

      <div className="h-[128px] overflow-hidden">
        <Skyline seed={city.name} hue={city.hue} className="h-full w-full" />
      </div>

      <div className="relative -mt-5 space-y-3 px-3">
        <div className="rounded-2xl bg-white px-5 py-3 shadow-card">
          {info.map(([k, v]) => (
            <div key={k} className="flex gap-4 py-1.5">
              <span className="w-[72px] shrink-0 text-[14px] text-gray-500">{k}</span>
              <span className="min-w-0 flex-1 text-[15px] font-semibold">{v}</span>
            </div>
          ))}
        </div>

        {city.chain && (
          <section className="rounded-2xl bg-white p-3.5 shadow-card">
            <h2 className="mb-3 text-[16px] font-bold">产业链结构</h2>
            <div className="flex items-stretch gap-0.5">
              {(["up", "mid", "down"] as const).map((k, i) => (
                <div key={k} className="flex min-w-0 flex-1 items-center gap-1">
                  {i > 0 && <ArrowRight size={14} className="shrink-0 text-ind-500" />}
                  <div
                    className={cn(
                      "flex min-h-[64px] min-w-0 flex-1 flex-col items-center justify-center rounded-lg border px-1 py-2 text-center",
                      k === stage ? "border-ind-500 bg-ind-500 text-white shadow-[0_6px_16px_rgba(31,99,255,0.3)]" : "border-ind-200 bg-ind-50/60",
                    )}
                  >
                    <span className="text-[14px] font-bold">{city.chain![k].title}</span>
                    <span className={cn("mt-1 text-[10.5px] leading-snug", k === stage ? "text-white/90" : "text-gray-600")}>{city.chain![k].desc}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        <FilterBar items={[industryFilter(), scaleFilter, tagFilter(), { label: "更多筛选", groups: [ageGroup] }]} />

        <section>
          <h2 className="mb-2.5 px-1 text-[16px] font-bold">
            企业列表 <span className="text-[13px] font-normal text-muted">（共 {companies.total} 家）</span>
          </h2>
          {companies.rows.length ? (
            <div className="space-y-2.5">
              {companies.rows.map((row) => (
                <CompanyCard key={row.company.id} row={row} variant="detail" />
              ))}
            </div>
          ) : (
            <Empty title="暂无符合条件的企业" desc="换个筛选条件试试" className="rounded-2xl bg-white py-8" />
          )}
        </section>
      </div>
    </div>
  );
}
