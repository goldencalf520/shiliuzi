import Link from "next/link";
import { adminDemands } from "@/server/services/industry";
import { FilterTabs, SearchForm, Table, Td } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { Badge } from "@/components/ui";
import { DEMAND_KINDS, DEMAND_STATUS, type DemandKind, type DemandStatus } from "@/shared/industry";
import { fmt } from "@/shared/format";

export const metadata = { title: "产业对接需求" };

type SP = { kind?: string; status?: string; q?: string };

export default async function AdminDemands({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams;
  const rows = await adminDemands(sp);
  const q = (patch: Partial<SP>) => {
    const n = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/industry?${n}`;
  };
  return (
    <div>
      <SearchForm action="/admin/industry" placeholder="搜索编号 / 描述 / 联系人 / 手机号 / 企业" defaultValue={sp.q} hidden={{ kind: sp.kind, status: sp.status }} />
      <div className="flex flex-wrap gap-6">
        <FilterTabs
          value={sp.kind ?? ""}
          items={[{ value: "", label: "全部类型", href: q({ kind: undefined }) }, ...Object.entries(DEMAND_KINDS).map(([value, label]) => ({ value, label, href: q({ kind: value }) }))]}
        />
        <FilterTabs
          value={sp.status ?? ""}
          items={[{ value: "", label: "全部状态", href: q({ status: undefined }) }, ...Object.entries(DEMAND_STATUS).map(([value, label]) => ({ value, label, href: q({ status: value }) }))]}
        />
      </div>
      <Table head={["编号 / 类型", "描述", "意向地区 / 企业", "联系人", "提交时间", "状态", "操作"]} empty={rows.length === 0}>
        {rows.map((d) => (
          <tr key={d.id} className="hover:bg-gray-50/60">
            <Td>
              <p className="font-mono text-xs">{d.no}</p>
              <Badge tone={d.kind === "buy" ? "blue" : d.kind === "supply" ? "green" : "purple"} className="mt-1">
                {DEMAND_KINDS[d.kind as DemandKind]}
              </Badge>
            </Td>
            <Td className="max-w-[320px]">
              <p className="text-[13px] leading-relaxed">{d.description}</p>
              {d.adminNote && <p className="mt-1 text-xs text-muted">备注：{d.adminNote}</p>}
            </Td>
            <Td className="text-xs">
              <p>{d.region || "—"}</p>
              {d.companyId ? (
                <Link href={`/industry/companies/${d.companyId}`} target="_blank" className="text-brand-500 underline">
                  {d.companyName}
                </Link>
              ) : (
                <p className="text-muted">{d.companyName || "—"}</p>
              )}
            </Td>
            <Td>
              <p>{d.contactName}</p>
              <p className="text-xs text-muted">{d.contactPhone}</p>
            </Td>
            <Td className="text-xs whitespace-nowrap text-muted">
              {fmt(d.createdAt, "YYYY-MM-DD HH:mm")}
              {d.handledAt && <p>处理：{fmt(d.handledAt, "MM-DD HH:mm")}</p>}
            </Td>
            <Td>
              <Badge tone={d.status === "pending" ? "orange" : d.status === "contacted" ? "green" : "gray"}>{DEMAND_STATUS[d.status as DemandStatus]}</Badge>
            </Td>
            <Td>
              <div className="flex flex-wrap gap-1.5">
                {d.status !== "contacted" && <RowAction path={`/admin/industry/demands/${d.id}`} body={{ status: "contacted" }} label="标记已对接" variant="green" prompt="填写对接结果（用户可见）" promptKey="note" />}
                {d.status !== "closed" && <RowAction path={`/admin/industry/demands/${d.id}`} body={{ status: "closed" }} label="关闭" variant="danger" prompt="填写关闭原因（用户可见）" promptKey="note" />}
                {d.status !== "pending" && <RowAction path={`/admin/industry/demands/${d.id}`} body={{ status: "pending" }} label="重新打开" confirm="确认重新打开该需求？" />}
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
