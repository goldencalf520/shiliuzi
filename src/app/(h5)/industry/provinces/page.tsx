import { listProvinces } from "@/server/services/industry";
import { NavBar } from "@/components/client";
import { ProvinceIndex } from "@/components/industry/client";

export const metadata = { title: "选择省份" };

export default async function ProvincesPage({ searchParams }: { searchParams: Promise<{ current?: string }> }) {
  const [provinces, sp] = await Promise.all([listProvinces(), searchParams]);
  return (
    <div className="min-h-dvh bg-white pb-10">
      <NavBar title="选择省份" capsule={false} />
      <ProvinceIndex
        current={sp.current}
        provinces={provinces.map((p) => ({ code: p.code, name: p.name, abbr: p.abbr, letter: p.letter, hue: p.hue, industries: p.industries, hot: p.hot, sort: p.sort }))}
      />
    </div>
  );
}
