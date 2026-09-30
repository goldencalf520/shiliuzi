import Link from "next/link";
import { Atom, Car, Cog, Cpu, Factory, FlaskConical, Gem, Globe, Layers, Pill, ShoppingBag, Wheat, Zap } from "lucide-react";
import { industryStats } from "@/server/services/industry";
import { NavBar } from "@/components/client";

export const metadata = { title: "热门产业" };

const ICONS: Record<string, typeof Cpu> = { cpu: Cpu, factory: Factory, zap: Zap, car: Car, pill: Pill, layers: Layers, cog: Cog, globe: Globe, flask: FlaskConical, gem: Gem, wheat: Wheat, bag: ShoppingBag };
const COLORS = ["#1f63ff", "#ff9500", "#12a7b8", "#ff5a1f", "#7c4dff", "#00a870", "#e6a100", "#0a84ff", "#d6336c", "#8d6e63", "#43a047", "#f06292"];

export default async function SectorsPage() {
  const list = await industryStats();
  return (
    <div className="min-h-dvh bg-page pb-10">
      <NavBar title="热门产业" capsule={false} />
      <div className="space-y-2.5 px-3 pt-2">
        {list.map((i, idx) => {
          const Icon = ICONS[i.icon] ?? Atom;
          const color = COLORS[idx % COLORS.length];
          return (
            <Link key={i.name} href={`/industry/search?tab=company&industry=${encodeURIComponent(i.name)}`} className="flex gap-3 rounded-2xl bg-white p-3.5 shadow-card">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl text-white" style={{ background: color }}>
                <Icon size={24} />
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[16px] font-bold">{i.name}</p>
                  <span className="shrink-0 text-xs text-ind-600">入驻企业 {i.companies} 家</span>
                </div>
                <p className="mt-1 text-[13px] leading-relaxed text-gray-500">{i.desc}</p>
                {i.provinces.length > 0 && (
                  <p className="mt-1.5 truncate text-xs text-gray-600">
                    优势省份：{i.provinces.slice(0, 5).join("、")}
                    {i.provinces.length > 5 && ` 等 ${i.provinces.length} 个`}
                  </p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
