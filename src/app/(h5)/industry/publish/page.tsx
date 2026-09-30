import { eq } from "drizzle-orm";
import { pageUser } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { getCompany, listProvinces } from "@/server/services/industry";
import { NavBar } from "@/components/client";
import { PublishForm, type RegionOption } from "@/components/industry/client";
import { maskPhone } from "@/shared/format";

export const metadata = { title: "发布需求 / 供应" };

type SP = { kind?: string; company?: string; city?: string; province?: string };

export default async function PublishPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const qs = new URLSearchParams(Object.entries(sp).filter(([, v]) => v) as [string, string][]);
  const user = await pageUser(`/industry/publish${qs.size ? `?${qs}` : ""}`);
  const db = await getDb();
  const [provinces, cities, company] = await Promise.all([
    listProvinces(),
    db.select({ id: s.indCities.id, name: s.indCities.name, provinceId: s.indCities.provinceId }).from(s.indCities).orderBy(s.indCities.sort),
    Number(sp.company) > 0 ? getCompany(Number(sp.company)) : Promise.resolve(null),
  ]);
  const regions: RegionOption[] = provinces.map((p) => ({ id: p.id, name: p.name, cities: cities.filter((c) => c.provinceId === p.id).map(({ id, name }) => ({ id, name })) }));

  // 预填意向地区：指定城市 > 指定省份 > 意向企业所在地
  let initialRegion: { provinceId: number; cityId?: number } | null = null;
  const cityId = Number(sp.city) || company?.company.cityId;
  const city = cityId ? cities.find((c) => c.id === cityId) : undefined;
  if (city) initialRegion = { provinceId: city.provinceId, cityId: city.id };
  else if (Number(sp.province) > 0) {
    const [p] = await db.select({ id: s.indProvinces.id }).from(s.indProvinces).where(eq(s.indProvinces.id, Number(sp.province)));
    if (p) initialRegion = { provinceId: p.id };
  } else if (company) initialRegion = { provinceId: company.company.provinceId };

  return (
    <div className="min-h-dvh bg-white">
      <NavBar title="发布需求 / 供应" capsule={false} />
      <PublishForm
        initialKind={sp.kind === "supply" ? "supply" : "buy"}
        regions={regions}
        company={company ? { id: company.company.id, name: company.company.name } : null}
        initialRegion={initialRegion}
        contactName={user.realName || ""}
        phoneMasked={maskPhone(user.phone)}
      />
    </div>
  );
}
