import { listVerifications } from "@/server/services/tickets";
import { Table, Td } from "@/components/admin/ui";
import { Badge } from "@/components/ui";
import { VERIFY_FAIL_REASONS, type VerifyFailReason } from "@/shared/constants";
import { fmt } from "@/shared/format";

export const metadata = { title: "核销记录" };

export default async function AdminVerifications() {
  const rows = await listVerifications("all", 200);
  return (
    <Table head={["时间", "核销码", "凭证", "持有人", "核销点", "操作员", "结果"]} empty={rows.length === 0}>
      {rows.map(({ v, t, op }) => (
        <tr key={v.id}>
          <Td className="text-xs whitespace-nowrap text-muted">{fmt(v.createdAt, "YYYY-MM-DD HH:mm:ss")}</Td>
          <Td className="font-mono text-xs">{v.code}</Td>
          <Td>{t ? `${t.title} · ${t.typeName}` : "—"}</Td>
          <Td>{t?.holderName ?? "—"}</Td>
          <Td>{v.gate}</Td>
          <Td>{op?.nickname}</Td>
          <Td>{v.success ? <Badge tone="green">成功</Badge> : <Badge tone="brand">{VERIFY_FAIL_REASONS[(v.reason ?? "invalid") as VerifyFailReason]}</Badge>}</Td>
        </tr>
      ))}
    </Table>
  );
}
