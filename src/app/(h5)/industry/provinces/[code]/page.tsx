import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, ChevronRight, Factory, Landmark, Target } from "lucide-react";
import { getProvince } from "@/server/services/industry";
import { NavBar } from "@/components/client";
import { CityRow, CompanyCard, SectionTitle } from "@/components/industry/cards";
import { Skyline } from "@/components/industry/visuals";
import { Empty } from "@/components/ui";
import { fmtStat } from "@/shared/industry";

export async function generateMetadata({ params }: { params: Promise<{ code: string }> }) {
  const d = await getProvince((await params).code);
  return { title: d ? `${d.province.name}产业信息` : "省份产业信息" };
}

export default async function ProvincePage({ params, searchParams }: { params: Promise<{ code: string }>; searchParams: Promise<{ industry?: string }> }) {
  const [{ code }, sp] = await Promise.all([params, searchParams]);
  const d = await getProvince(code);
  if (!d) notFound();
  const { province: p, cities, leaders } = d;
  // Tapping an 优势产业 chip narrows the key cities to that industry
  const picked = sp.industry && p.industries.includes(sp.industry) ? sp.industry : null;
  const active = picked ?? p.industries[0];
  const shown = picked ? cities.filter((c) => c.leadIndustry === picked || c.industries.some((t) => t.includes(picked) || picked.includes(t))) : cities;
  const list = shown.length ? shown : cities;

  return (
    <div className="min-h-dvh bg-page pb-8">
      <div className="relative h-[230px] overflow-hidden">
        <Skyline seed={p.name} hue={p.hue} className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-b from-ind-700/70 via-ind-600/30 to-transparent" />
        <NavBar tone="transparent" capsule={false} className="absolute inset-x-0 top-0 [&_button]:bg-transparent" fallbackHref="/industry/provinces" />
        <div className="absolute top-14 left-5 text-white">
          <h1 className="text-[34px] font-black tracking-wide drop-shadow">{p.name}</h1>
          <p className="mt-1 text-[14px] font-semibold text-amber-300 drop-shadow">{p.slogan}</p>
        </div>
      </div>

      <div className="relative -mt-12 space-y-3 px-3">
        <div className="grid grid-cols-4 rounded-2xl bg-white px-1 py-4 shadow-card">
          <div className="flex flex-col items-center gap-1 text-center">
            <Target size={22} className="text-ind-500" />
            <span className="text-[12px] text-gray-500">主导产业</span>
            <span className="text-[14px] font-bold text-ind-600">{p.leadIndustry}</span>
          </div>
          {p.govUrl ? (
            <a href={p.govUrl} target="_blank" rel="noreferrer" className="flex flex-col items-center gap-1 text-center">
              <Landmark size={22} className="text-ind-500" />
              <span className="text-[12px] text-gray-500">政务官网</span>
              <span className="flex items-center text-[13px] font-medium text-gray-700">
                查看政策 <ChevronRight size={13} />
              </span>
            </a>
          ) : (
            <div className="flex flex-col items-center gap-1 text-center">
              <Landmark size={22} className="text-ind-500" />
              <span className="text-[12px] text-gray-500">政务官网</span>
              <span className="text-[13px] text-gray-400">暂无</span>
            </div>
          )}
          <div className="flex flex-col items-center gap-1 text-center">
            <Building2 size={22} className="text-ind-500" />
            <span className="text-[12px] text-gray-500">园区数量</span>
            <span className="text-[15px] font-bold">
              {p.parkCount} <span className="text-[12px] font-normal">个</span>
            </span>
          </div>
          <div className="flex flex-col items-center gap-1 text-center">
            <Factory size={22} className="text-ind-500" />
            <span className="text-[12px] text-gray-500">重点企业</span>
            <span className="text-[15px] font-bold">{fmtStat(p.companyStat)}</span>
          </div>
        </div>

        <section className="rounded-2xl bg-white p-3.5 shadow-card">
          <SectionTitle title="优势产业" />
          <div className="no-scrollbar -mx-3.5 flex gap-2 overflow-x-auto px-3.5">
            {p.industries.map((t) => (
              <Link
                key={t}
                replace
                scroll={false}
                href={`/industry/provinces/${p.code}?industry=${encodeURIComponent(t)}`}
                className={
                  t === active
                    ? "flex h-8 shrink-0 items-center rounded-lg border border-ind-400 bg-ind-50 px-3 text-[13px] font-semibold text-ind-600"
                    : "flex h-8 shrink-0 items-center rounded-lg border border-gray-200 px-3 text-[13px] text-gray-700"
                }
              >
                {t}
              </Link>
            ))}
          </div>

          <SectionTitle title="重点市区" className="mt-4 mb-0" />
          <div className="divide-y divide-line">
            {list.map((c) => (
              <CityRow key={c.id} city={c} />
            ))}
          </div>
          {cities.length === 0 && <p className="py-6 text-center text-sm text-muted">暂无重点市区数据</p>}
        </section>

        <p className="-mt-1 px-1 text-[11px] text-gray-400">园区数量、重点企业为统计口径，仅供参考；下方为已入驻平台的企业。</p>

        <section>
          <SectionTitle title="代表企业（省级龙头）" sub={`· 平台入驻 ${d.listed} 家`} more="更多" href={`/industry/search?tab=company&province=${p.id}`} className="px-1" />
          {leaders.length ? (
            <div className="space-y-2.5">
              {leaders.map((row) => (
                <CompanyCard key={row.company.id} row={row} variant="leader" />
              ))}
            </div>
          ) : (
            <Empty title="暂无入驻企业" desc="欢迎企业入驻，发布产品与产能信息" className="rounded-2xl bg-white py-8" />
          )}
        </section>
      </div>
    </div>
  );
}
