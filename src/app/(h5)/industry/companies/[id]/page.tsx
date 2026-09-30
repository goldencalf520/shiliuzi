import { notFound } from "next/navigation";
import { getCurrentUser } from "@/server/auth";
import { getCompany, recordView } from "@/server/services/industry";
import { NavBar } from "@/components/client";
import { CertGallery, CompanyActionBar, ExpandText, FavoriteStar, PhoneCell } from "@/components/industry/client";
import { CertThumb, CompanyLogo, CompanyTags } from "@/components/industry/visuals";
import { fmtEmployees } from "@/shared/industry";
import { maskPhone } from "@/shared/format";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const d = await getCompany(Number((await params).id));
  return { title: d?.company.name ?? "企业信息" };
}

export default async function CompanyPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await getCurrentUser();
  const d = Number.isInteger(id) && id > 0 ? await getCompany(id, { userId: user?.id, countView: true }) : null;
  if (!d) notFound();
  if (user) await recordView(user.id, "company", id);
  const c = d.company;
  const location = [d.provinceName, d.cityName, c.district].filter(Boolean).join(" / ");
  const stats = [
    ["成立时间", c.foundedYear ? `${c.foundedYear} 年` : null],
    ["员工规模", c.employees ? fmtEmployees(c.employees) : null],
    ["厂房面积", c.plantArea],
    ["年产能", c.capacity],
  ].filter((x): x is [string, string] => !!x[1]);

  return (
    <div className="min-h-dvh bg-white">
      <NavBar capsule={false} right={<FavoriteStar type="company" id={c.id} initial={d.favorited} />} />

      <div className="px-4 pt-1">
        <div className="flex items-start gap-3.5">
          <CompanyLogo text={c.logoText} color={c.logoColor} src={c.logo} size={76} className="ring-0" />
          <div className="min-w-0 flex-1">
            <h1 className="text-[19px] leading-snug font-bold">{c.name}</h1>
            <CompanyTags tags={c.tags} max={4} className="mt-2" />
            <p className="mt-2 text-[13px] text-gray-600">{location}</p>
          </div>
        </div>
        <p className="mt-3 text-center text-[14px] text-gray-700">{c.products.join(" / ")}</p>

        {stats.length > 0 && (
          <div className="mt-4 grid divide-x divide-line rounded-2xl border border-line py-3.5" style={{ gridTemplateColumns: `repeat(${stats.length}, minmax(0,1fr))` }}>
            {stats.map(([k, v]) => (
              <div key={k} className="text-center">
                <p className="text-[12px] text-gray-500">{k}</p>
                <p className="mt-1 text-[17px] font-bold">{v}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      <section className="border-b-8 border-page px-4 py-5">
        <h2 className="mb-2.5 text-[17px] font-bold">企业简介</h2>
        <ExpandText text={c.intro || "暂无简介"} />
      </section>

      {c.certificates.length > 0 && (
        <section className="border-b-8 border-page px-4 py-5">
          <h2 className="mb-3 text-[17px] font-bold">资质证书</h2>
          <CertGallery items={c.certificates.map((cert) => ({ name: cert.name, thumb: <CertThumb cert={cert} />, large: <CertThumb cert={cert} className="p-6 [&_span]:text-[16px]" /> }))} />
        </section>
      )}

      <section className="px-4 py-5">
        <h2 className="mb-1.5 text-[17px] font-bold">联系方式</h2>
        {c.contactName && (
          <div className="flex items-center gap-3 py-2.5">
            <span className="w-20 shrink-0 text-[14px] text-gray-600">联系人</span>
            <span className="text-[15px]">{c.contactName}</span>
          </div>
        )}
        {c.contactPhone && <PhoneCell companyId={c.id} masked={maskPhone(c.contactPhone)} />}
        {c.website && (
          <div className="flex items-center gap-3 py-2.5">
            <span className="w-20 shrink-0 text-[14px] text-gray-600">企业官网</span>
            <a href={c.website} target="_blank" rel="noreferrer" className="min-w-0 truncate text-[15px] text-ind-600">
              {c.website}
            </a>
          </div>
        )}
      </section>

      <CompanyActionBar companyId={c.id} favorited={d.favorited} hasPhone={!!c.contactPhone} />
    </div>
  );
}
