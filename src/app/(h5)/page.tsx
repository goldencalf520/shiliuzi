import Link from "next/link";
import { Compass, Flame, Handshake, Search, ShoppingCart, Ticket } from "lucide-react";
import { listCompanies, listHotProvinces } from "@/server/services/industry";
import { CompanyCard, SectionTitle } from "@/components/industry/cards";
import { NetworkArt, Skyline } from "@/components/industry/visuals";
import { IndustryTabBar } from "@/components/tabbar";
import { fmtStat } from "@/shared/industry";

export const metadata = { title: { absolute: "石榴籽 · 全国产业资源对接平台" } };

const QUICK = [
  { href: "/industry/provinces", label: "按省份查产业", icon: Compass, bg: "linear-gradient(135deg,#4f8dff,#1f63ff)" },
  { href: "/industry/sectors", label: "热门产业", icon: Flame, bg: "linear-gradient(135deg,#ffc53d,#ff9500)" },
  { href: "/industry/publish?kind=buy", label: "我要采购", icon: ShoppingCart, bg: "linear-gradient(135deg,#ff8a3d,#ff5a1f)" },
  { href: "/industry/publish?kind=supply", label: "我要对接", icon: Handshake, bg: "linear-gradient(135deg,#35d0c8,#12a7b8)" },
  { href: "/ticketing", label: "票务平台", icon: Ticket, bg: "linear-gradient(135deg,#ff5a92,#ec1263)" },
];

export default async function IndustryHomePage() {
  const [hot, recommended] = await Promise.all([listHotProvinces(6), listCompanies({ recommended: true, limit: 4 })]);
  const companies = recommended.rows.length >= 2 ? recommended.rows : (await listCompanies({ limit: 4 })).rows;

  return (
    <div className="min-h-dvh bg-page">
      <header className="relative overflow-hidden bg-ind-hero px-4 pt-7 pb-14 text-white">
        <NetworkArt className="pointer-events-none absolute -top-2 -right-6 w-[58%] max-w-[260px] opacity-90" />
        <div className="relative">
          <h1 className="text-[24px] leading-tight font-black tracking-wide drop-shadow-sm">
            石榴籽全国产业
            <br className="min-[400px]:hidden" />
            对接平台
          </h1>
          <p className="mt-2 text-[14px] text-white/85">产业信息透明化　资源对接高效化</p>
        </div>
        <Link href="/industry/search?focus=1" className="relative mt-5 flex h-11 items-center gap-2 rounded-full bg-white pr-2 pl-4 text-[14px] text-gray-400 shadow-lg">
          <Search size={18} />
          <span className="flex-1">搜索产业 / 企业 / 地区</span>
          <Search size={20} className="text-ind-500" />
        </Link>
      </header>

      <div className="relative -mt-7 space-y-3 px-3">
        <nav className="grid grid-cols-5 rounded-2xl bg-white px-0.5 py-4 shadow-card">
          {QUICK.map((q) => (
            <Link key={q.label} href={q.href} className="flex flex-col items-center gap-2">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-white shadow-md" style={{ backgroundImage: q.bg }}>
                <q.icon size={24} strokeWidth={2.2} />
              </span>
              <span className="text-center text-[11.5px] leading-tight font-medium whitespace-nowrap text-gray-800">{q.label}</span>
            </Link>
          ))}
        </nav>

        <section className="rounded-2xl bg-white p-3.5 shadow-card">
          <SectionTitle title="热门省份" more="更多" href="/industry/provinces" />
          <div className="no-scrollbar -mx-3.5 flex gap-2 overflow-x-auto px-3.5">
            {hot.map((p) => (
              <Link key={p.code} href={`/industry/provinces/${p.code}`} className="relative h-[112px] w-[calc((100%-24px)/4)] min-w-[76px] shrink-0 overflow-hidden rounded-xl">
                <Skyline seed={p.name} hue={p.hue} className="absolute inset-0 h-full w-full" />
                <span className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
                <span className="absolute bottom-2 left-2 text-white">
                  <span className="block text-[15px] font-bold">{p.name}</span>
                  <span className="text-[11px] text-white/85">{fmtStat(p.companyStat)}企业</span>
                </span>
              </Link>
            ))}
          </div>
        </section>

        <section className="pb-2">
          <SectionTitle title="推荐企业" more="更多" href="/industry/search?tab=company" className="px-1 pt-1" />
          <div className="space-y-2.5">
            {companies.map((row) => (
              <CompanyCard key={row.company.id} row={row} variant="connect" />
            ))}
          </div>
        </section>
      </div>
      <IndustryTabBar active="home" />
    </div>
  );
}
