import { Badge, Empty } from "./ui";
import { VERIFY_FAIL_REASONS, type VerifyFailReason } from "@/shared/constants";
import { fmt } from "@/shared/format";
import type { listVerifications } from "@/server/services/tickets";

export function VerifyRecords({ rows }: { rows: Awaited<ReturnType<typeof listVerifications>> }) {
  if (!rows.length) return <Empty title="暂无核销记录" />;
  const ok = rows.filter((r) => r.v.success).length;
  return (
    <div className="space-y-2.5 px-3 pt-2">
      <div className="grid grid-cols-3 rounded-card bg-white py-3 text-center shadow-card">
        <div>
          <p className="text-[20px] font-bold">{rows.length}</p>
          <p className="text-xs text-muted">扫码次数</p>
        </div>
        <div>
          <p className="text-[20px] font-bold text-emerald-600">{ok}</p>
          <p className="text-xs text-muted">核销成功</p>
        </div>
        <div>
          <p className="text-[20px] font-bold text-brand-500">{rows.length - ok}</p>
          <p className="text-xs text-muted">核销失败</p>
        </div>
      </div>
      {rows.map(({ v, t, op }) => (
        <div key={v.id} className="rounded-card bg-white p-3.5 shadow-card">
          <div className="flex items-center gap-2">
            <span className="flex-1 truncate font-semibold">{t ? `${t.title} · ${t.typeName}` : v.code}</span>
            {v.success ? <Badge tone="green">核销成功</Badge> : <Badge tone="brand">{VERIFY_FAIL_REASONS[(v.reason ?? "invalid") as VerifyFailReason]}</Badge>}
          </div>
          <p className="mt-1 text-xs text-muted">
            核销码 {v.code} {t && `· 持有人 ${t.holderName}`}
          </p>
          <p className="text-xs text-muted">
            {fmt(v.createdAt, "YYYY-MM-DD HH:mm:ss")} · {v.gate} · 操作员 {op?.nickname}
          </p>
        </div>
      ))}
    </div>
  );
}
