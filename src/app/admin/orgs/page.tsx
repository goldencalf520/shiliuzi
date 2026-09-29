import { adminOrgs } from "@/server/services/admin";
import { FilterTabs, Table, Td } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { Badge } from "@/components/ui";
import { MERCHANT_KINDS, ORG_STATUS, ORG_TYPES, type MerchantKind, type OrgStatus, type OrgType } from "@/shared/constants";
import { fmt, maskPhone } from "@/shared/format";

export const metadata = { title: "入驻审核" };

export default async function AdminOrgs({ searchParams }: { searchParams: Promise<{ type?: string; status?: string }> }) {
  const sp = await searchParams;
  const rows = await adminOrgs(sp);
  const q = (patch: Record<string, string | undefined>) => {
    const n = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/orgs?${n}`;
  };
  return (
    <div>
      <div className="flex flex-wrap gap-6">
        <FilterTabs
          value={sp.type ?? ""}
          items={[
            { value: "", label: "全部主体", href: q({ type: undefined }) },
            { value: "merchant", label: "商家", href: q({ type: "merchant" }) },
            { value: "organizer", label: "赛事方", href: q({ type: "organizer" }) },
          ]}
        />
        <FilterTabs
          value={sp.status ?? ""}
          items={[
            { value: "", label: "全部状态", href: q({ status: undefined }) },
            { value: "pending", label: "审核中", href: q({ status: "pending" }) },
            { value: "approved", label: "已入驻", href: q({ status: "approved" }) },
            { value: "rejected", label: "已驳回", href: q({ status: "rejected" }) },
            { value: "disabled", label: "已停用", href: q({ status: "disabled" }) },
          ]}
        />
      </div>
      <Table head={["主体", "类型", "联系人", "资质材料", "结算账户", "申请时间", "状态", "操作"]} empty={rows.length === 0}>
        {rows.map(({ org: o, owner }) => (
          <tr key={o.id} className="hover:bg-gray-50/60">
            <Td>
              <p className="font-semibold">{o.name}</p>
              <p className="text-xs text-muted">
                {o.category} · {o.address}
              </p>
            </Td>
            <Td>
              <Badge tone={o.type === "merchant" ? "orange" : "blue"}>{ORG_TYPES[o.type as OrgType]}</Badge>
              <p className="mt-1 text-xs text-muted">{MERCHANT_KINDS[o.kind as MerchantKind]}</p>
            </Td>
            <Td>
              <p>{o.contactName}</p>
              <p className="text-xs text-muted">{maskPhone(o.contactPhone)}</p>
              <p className="text-xs text-muted">账号：{owner.nickname}</p>
            </Td>
            <Td>
              <div className="flex max-w-[220px] flex-wrap gap-1">
                {o.licenses.map((l) =>
                  l.image ? (
                    <a key={l.name} href={l.image} target="_blank" rel="noreferrer" className="rounded bg-emerald-50 px-1.5 py-0.5 text-[11px] text-emerald-600 underline">
                      {l.name}
                    </a>
                  ) : (
                    <span key={l.name} className="rounded bg-gray-100 px-1.5 py-0.5 text-[11px] text-gray-500">
                      {l.name}
                    </span>
                  ),
                )}
              </div>
            </Td>
            <Td>
              <p className="text-xs">{o.bank?.bank}</p>
              <p className="text-xs text-muted">{o.bank?.account}</p>
            </Td>
            <Td className="whitespace-nowrap text-xs text-muted">{fmt(o.createdAt, "YYYY-MM-DD HH:mm")}</Td>
            <Td>
              <Badge tone={o.status === "pending" ? "orange" : o.status === "approved" ? "green" : o.status === "rejected" ? "brand" : "gray"}>{ORG_STATUS[o.status as OrgStatus]}</Badge>
              {o.partnerCode && <p className="mt-1 text-[11px] text-muted">{o.partnerCode}</p>}
            </Td>
            <Td>
              <div className="flex flex-wrap gap-1.5">
                {o.status === "pending" && (
                  <>
                    <RowAction path={`/admin/orgs/${o.id}`} body={{ action: "approve" }} label="通过" variant="green" confirm={`确认「${o.name}」入驻审核通过？`} />
                    <RowAction path={`/admin/orgs/${o.id}`} body={{ action: "reject" }} label="驳回" variant="danger" prompt="请填写驳回原因（将通知申请人）" />
                  </>
                )}
                {o.status === "approved" && <RowAction path={`/admin/orgs/${o.id}`} body={{ action: "disable" }} label="停用" variant="danger" confirm="停用后该主体将无法使用工作台，确定吗？" />}
                {o.status === "disabled" && <RowAction path={`/admin/orgs/${o.id}`} body={{ action: "enable" }} label="恢复" />}
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
