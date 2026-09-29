import Link from "next/link";
import { adminOrders } from "@/server/services/admin";
import { FilterTabs, SearchForm, Table, Td } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { Badge } from "@/components/ui";
import { AUDIT_STATUS, ORDER_KINDS, ORDER_STATUS, type AuditStatus, type OrderKind, type OrderStatus } from "@/shared/constants";
import { fmt, maskPhone, yuan } from "@/shared/format";

export const metadata = { title: "订单与退款" };

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ kind?: string; status?: string; q?: string }> }) {
  const sp = await searchParams;
  const rows = await adminOrders(sp);
  const q = (patch: Record<string, string | undefined>) => {
    const n = new URLSearchParams(Object.entries({ ...sp, ...patch }).filter(([, v]) => v) as [string, string][]);
    return `/admin/orders?${n}`;
  };
  return (
    <div>
      <div className="flex flex-wrap gap-6">
        <FilterTabs
          value={sp.kind ?? ""}
          items={[
            { value: "", label: "全部订单", href: q({ kind: undefined }) },
            { value: "event", label: "赛事订单", href: q({ kind: "event" }) },
            { value: "mall", label: "商城订单", href: q({ kind: "mall" }) },
          ]}
        />
        <FilterTabs
          value={sp.status ?? ""}
          items={[{ value: "", label: "全部状态", href: q({ status: undefined }) }, ...(["pending", "paid", "shipped", "completed", "refunding", "refunded", "cancelled"] as OrderStatus[]).map((s) => ({ value: s, label: ORDER_STATUS[s], href: q({ status: s }) }))]}
        />
      </div>
      <SearchForm action="/admin/orders" placeholder="搜索订单号 / 手机号 / 昵称" defaultValue={sp.q} hidden={{ kind: sp.kind, status: sp.status }} />
      <Table head={["订单号", "类型", "内容", "买家", "商户/主办方", "金额", "状态", "时间", "操作"]} empty={rows.length === 0}>
        {rows.map(({ order: o, buyer, event, org, items }) => (
          <tr key={o.id} className="hover:bg-gray-50/60">
            <Td className="font-mono text-xs">{o.orderNo}</Td>
            <Td>
              <Badge tone={o.kind === "event" ? "blue" : "orange"}>{ORDER_KINDS[o.kind as OrderKind]}</Badge>
            </Td>
            <Td>
              <p className="max-w-[220px] truncate">{o.kind === "event" ? event?.title : items.map((i) => `${i.title}×${i.qty}`).join("、")}</p>
              {o.teamName && <p className="text-xs text-muted">团队：{o.teamName}</p>}
              {o.auditStatus !== "none" && <p className="text-xs text-muted">资审：{AUDIT_STATUS[o.auditStatus as AuditStatus]}</p>}
            </Td>
            <Td>
              <p>{buyer.nickname}</p>
              <p className="text-xs text-muted">{maskPhone(buyer.phone)}</p>
            </Td>
            <Td>{org?.name}</Td>
            <Td>
              <p className="font-semibold">¥{yuan(o.payAmount)}</p>
              {o.discount > 0 && <p className="text-xs text-muted">优惠 ¥{yuan(o.discount)}</p>}
              {o.refundAmount != null && <p className="text-xs text-violet-500">退款 ¥{yuan(o.refundAmount)}</p>}
            </Td>
            <Td>
              <Badge tone={o.status === "refunding" ? "purple" : o.status === "paid" ? "green" : o.status === "pending" ? "orange" : "gray"}>{ORDER_STATUS[o.status as OrderStatus]}</Badge>
              {o.refundReason && <p className="mt-1 max-w-[140px] truncate text-xs text-muted">{o.refundReason}</p>}
            </Td>
            <Td className="text-xs whitespace-nowrap text-muted">{fmt(o.createdAt, "MM-DD HH:mm")}</Td>
            <Td>
              <div className="flex gap-1.5">
                {o.status === "refunding" && (
                  <>
                    <RowAction path={`/admin/orders/${o.id}/refund`} body={{ action: "approve" }} label="同意退款" variant="green" confirm="平台介入：同意该退款？" />
                    <RowAction path={`/admin/orders/${o.id}/refund`} body={{ action: "reject" }} label="拒绝" variant="danger" confirm="拒绝该退款申请？" />
                  </>
                )}
                {o.status === "paid" && <RowAction path={`/admin/orders/${o.id}/refund`} body={{ action: "approve" }} label="平台退款" variant="danger" prompt="平台主动全额退款，请填写原因" />}
                <Link href={`/orders/${o.id}`} target="_blank" className="flex h-7 items-center rounded-md px-2.5 text-xs text-blue-500 ring-1 ring-blue-100">
                  详情
                </Link>
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
