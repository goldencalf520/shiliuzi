import Link from "next/link";
import { adminCompanies } from "@/server/services/industry";
import { SearchForm, Table, Td } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { CompanyLogo } from "@/components/industry/visuals";
import { Badge } from "@/components/ui";
import { fmtEmployees } from "@/shared/industry";

export const metadata = { title: "产业企业库" };

export default async function AdminCompanies({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const sp = await searchParams;
  const rows = await adminCompanies(sp.q);
  return (
    <div>
      <div className="flex flex-wrap items-start gap-3">
        <div className="flex-1">
          <SearchForm action="/admin/industry/companies" placeholder="搜索企业名称 / 行业" defaultValue={sp.q} />
        </div>
        <Link href="/admin/industry/companies/new" className="flex h-10 items-center gap-1 rounded-lg bg-brand-500 px-4 text-sm text-white">
          + 新增企业
        </Link>
      </div>
      <p className="mb-3 text-xs text-muted">共 {rows.length} 家。「首页推荐」展示在网站首页推荐企业；「省级龙头」展示在省份页代表企业。</p>
      <Table head={["企业", "地区", "行业 / 主营", "规模", "联系电话", "浏览", "标记", "状态", "操作"]} empty={rows.length === 0}>
        {rows.map(({ company: c, provinceName, cityName }) => (
          <tr key={c.id} className="hover:bg-gray-50/60">
            <Td>
              <div className="flex items-center gap-2.5">
                <CompanyLogo text={c.logoText} color={c.logoColor} src={c.logo} size={40} />
                <Link href={`/industry/companies/${c.id}`} target="_blank" className="font-semibold hover:text-brand-500">
                  {c.name}
                </Link>
              </div>
            </Td>
            <Td className="text-xs">{[provinceName, cityName].filter(Boolean).join(" / ")}</Td>
            <Td className="text-xs">
              <p>{c.industry}</p>
              <p className="text-muted">{c.products.join(" / ")}</p>
            </Td>
            <Td className="text-xs whitespace-nowrap">
              {c.foundedYear} 年 · {fmtEmployees(c.employees)} 人
            </Td>
            <Td className="text-xs whitespace-nowrap">
              <p>{c.contactName || "—"}</p>
              <p className="text-muted">{c.contactPhone || "未填写"}</p>
            </Td>
            <Td className="text-xs tabular-nums">{c.views}</Td>
            <Td>
              <div className="flex flex-col items-start gap-1">
                {c.recommended && <Badge tone="blue">首页推荐</Badge>}
                {c.provinceLeader && <Badge tone="orange">省级龙头</Badge>}
              </div>
            </Td>
            <Td>{c.status === "listed" ? <Badge tone="green">展示中</Badge> : <Badge tone="gray">已隐藏</Badge>}</Td>
            <Td>
              <div className="flex flex-wrap gap-1.5">
                <Link href={`/admin/industry/companies/${c.id}`} className="flex h-7 items-center rounded-md bg-brand-500 px-2.5 text-xs text-white hover:bg-brand-600">
                  编辑
                </Link>
                <RowAction path={`/admin/industry/companies/${c.id}`} body={{ recommended: !c.recommended }} label={c.recommended ? "取消推荐" : "首页推荐"} />
                <RowAction path={`/admin/industry/companies/${c.id}`} body={{ provinceLeader: !c.provinceLeader }} label={c.provinceLeader ? "取消龙头" : "设为龙头"} />
                {c.status === "listed" ? (
                  <RowAction path={`/admin/industry/companies/${c.id}`} body={{ status: "hidden" }} label="隐藏" variant="danger" confirm={`隐藏后「${c.name}」将不在网站展示，确定吗？`} />
                ) : (
                  <RowAction path={`/admin/industry/companies/${c.id}`} body={{ status: "listed" }} label="恢复展示" variant="green" />
                )}
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
