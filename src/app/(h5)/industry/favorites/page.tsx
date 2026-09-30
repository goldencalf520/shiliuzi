import Link from "next/link";
import { getCurrentUser } from "@/server/auth";
import { listFavorites, listHistory } from "@/server/services/industry";
import { Tabs } from "@/components/client";
import { ClearHistory, RemoveFavorite } from "@/components/industry/client";
import { CompanyLogo, Skyline } from "@/components/industry/visuals";
import { IndustryTabBar } from "@/components/tabbar";
import { Empty } from "@/components/ui";
import { fmt } from "@/shared/format";

export const metadata = { title: "我的收藏" };

type Item = Awaited<ReturnType<typeof listFavorites>>[number];

function ItemRow({ it, label, removable }: { it: Item; label: string; removable: boolean }) {
  if (it.type === "company") {
    const { company: c, provinceName, cityName } = it.co;
    return (
      <div className="flex items-center gap-3 py-3">
        <Link href={`/industry/companies/${c.id}`} className="flex min-w-0 flex-1 items-center gap-3">
          <CompanyLogo text={c.logoText} color={c.logoColor} src={c.logo} size={48} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold">{c.name}</p>
            <p className="mt-0.5 truncate text-xs text-gray-500">{[provinceName, cityName, c.district].filter(Boolean).join(" / ")}</p>
            <p className="mt-0.5 text-xs text-gray-400">
              {label}：{fmt(it.at, "YYYY-MM-DD HH:mm")}
            </p>
          </div>
        </Link>
        {removable && <RemoveFavorite type="company" id={c.id} />}
      </div>
    );
  }
  const { city, provinceName } = it.city;
  return (
    <div className="flex items-center gap-3 py-3">
      <Link href={`/industry/cities/${city.id}`} className="flex min-w-0 flex-1 items-center gap-3">
        <span className="h-12 w-12 shrink-0 overflow-hidden rounded-xl">
          <Skyline seed={city.name} hue={city.hue} className="h-full w-full" water={false} />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-bold">{city.name}</p>
          <p className="mt-0.5 text-xs text-gray-500">{provinceName}</p>
          <p className="mt-0.5 text-xs text-gray-400">
            {label}：{fmt(it.at, "YYYY-MM-DD HH:mm")}
          </p>
        </div>
      </Link>
      {removable && <RemoveFavorite type="city" id={city.id} />}
    </div>
  );
}

export default async function FavoritesPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab === "history" ? "history" : "fav";
  const user = await getCurrentUser();
  const tabs = (
    <div className="sticky top-0 z-30 bg-white">
      <Tabs
        tone="ind"
        value={tab}
        className="justify-center gap-10"
        items={[
          { value: "fav", label: "收藏", href: "/industry/favorites" },
          { value: "history", label: "历史浏览", href: "/industry/favorites?tab=history" },
        ]}
      />
    </div>
  );
  if (!user) {
    return (
      <div className="min-h-dvh bg-page">
        {tabs}
        <Empty
          title="登录后查看收藏与浏览记录"
          desc="收藏感兴趣的企业和地区，随时回看"
          action={
            <Link href={`/login?next=${encodeURIComponent(tab === "history" ? "/industry/favorites?tab=history" : "/industry/favorites")}`} className="flex h-11 w-full items-center justify-center rounded-full bg-ind-500 font-medium text-white">
              立即登录
            </Link>
          }
        />
        <IndustryTabBar active="favorites" />
      </div>
    );
  }

  const items = tab === "fav" ? await listFavorites(user.id) : await listHistory(user.id);
  const companies = items.filter((i) => i.type === "company");
  const cities = items.filter((i) => i.type === "city");

  return (
    <div className="min-h-dvh bg-page">
      {tabs}
      <div className="space-y-3 px-3 pt-3 pb-4">
        {items.length === 0 ? (
          <Empty
            title={tab === "fav" ? "还没有收藏" : "暂无浏览记录"}
            desc="去发现优质企业与产业地区吧"
            action={
              <Link href="/industry/provinces" className="flex h-11 w-full items-center justify-center rounded-full bg-ind-500 font-medium text-white">
                按省份查产业
              </Link>
            }
          />
        ) : tab === "fav" ? (
          <>
            {companies.length > 0 && (
              <section className="rounded-2xl bg-white px-3.5 pt-3 shadow-card">
                <h2 className="text-[15px] font-bold">收藏 · 企业（{companies.length}）</h2>
                <div className="divide-y divide-line">
                  {companies.map((it) => (
                    <ItemRow key={`c${it.type === "company" ? it.co.company.id : 0}`} it={it} label="收藏时间" removable />
                  ))}
                </div>
              </section>
            )}
            {cities.length > 0 && (
              <section className="rounded-2xl bg-white px-3.5 pt-3 shadow-card">
                <h2 className="text-[15px] font-bold">收藏 · 地区（{cities.length}）</h2>
                <div className="divide-y divide-line">
                  {cities.map((it) => (
                    <ItemRow key={`r${it.type === "city" ? it.city.city.id : 0}`} it={it} label="收藏时间" removable />
                  ))}
                </div>
              </section>
            )}
          </>
        ) : (
          <section className="rounded-2xl bg-white px-3.5 pt-3 shadow-card">
            <div className="flex items-center justify-between">
              <h2 className="text-[15px] font-bold">最近浏览（{items.length}）</h2>
              <ClearHistory />
            </div>
            <div className="divide-y divide-line">
              {items.map((it) => (
                <ItemRow key={it.type === "company" ? `c${it.co.company.id}` : `r${it.city.city.id}`} it={it} label="浏览时间" removable={false} />
              ))}
            </div>
          </section>
        )}
      </div>
      <IndustryTabBar active="favorites" />
    </div>
  );
}
