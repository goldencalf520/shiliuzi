import Link from "next/link";
import { adminEvents } from "@/server/services/admin";
import { FilterTabs, SearchForm, Table, Td } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { Badge, Img } from "@/components/ui";
import { EVENT_PHASES, EVENT_STATUS, SPORTS, type EventStatus, type Sport } from "@/shared/constants";
import { fmt } from "@/shared/format";

export const metadata = { title: "赛事审核与管理" };

export default async function AdminEvents({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const { rows, counts } = await adminEvents(sp);
  const tabs = ["", "pending", "published", "rejected", "offline", "draft"];
  return (
    <div>
      <FilterTabs
        value={sp.status ?? ""}
        items={tabs.map((s) => ({ value: s, label: s ? EVENT_STATUS[s as EventStatus] : "全部", href: `/admin/events${s ? `?status=${s}` : ""}`, count: s ? (counts[s] ?? 0) : Object.values(counts).reduce((a, b) => a + b, 0) }))}
      />
      <SearchForm action="/admin/events" placeholder="搜索赛事名称 / 城市" defaultValue={sp.q} hidden={{ status: sp.status }} />
      <Table head={["赛事", "主办方", "地点 / 时间", "状态", "售出", "操作"]} empty={rows.length === 0}>
        {rows.map(({ event: e, org, phase, sold, types }) => (
          <tr key={e.id} className="hover:bg-gray-50/60">
            <Td>
              <div className="flex items-center gap-3">
                <Img src={e.cover} className="h-12 w-20 shrink-0 rounded-lg" />
                <div className="min-w-0">
                  <p className="max-w-[260px] truncate font-semibold">{e.title}</p>
                  <p className="text-xs text-muted">
                    {SPORTS[e.sport as Sport]} · {types.length} 个票种 {e.featured && <Badge tone="orange">推荐</Badge>}
                  </p>
                </div>
              </div>
            </Td>
            <Td>{org.name}</Td>
            <Td>
              <p>{e.city}</p>
              <p className="text-xs text-muted">{fmt(e.startAt, "YYYY-MM-DD HH:mm")}</p>
            </Td>
            <Td>
              <Badge tone={e.status === "pending" ? "orange" : e.status === "published" ? "green" : e.status === "rejected" ? "brand" : "gray"}>{EVENT_STATUS[e.status as EventStatus]}</Badge>
              {e.status === "published" && <p className="mt-1 text-xs text-muted">{EVENT_PHASES[phase]}</p>}
              {e.rejectReason && e.status === "rejected" && <p className="mt-1 max-w-[160px] truncate text-xs text-red-400">{e.rejectReason}</p>}
            </Td>
            <Td>{sold}</Td>
            <Td>
              <div className="flex flex-wrap gap-1.5">
                {e.status === "pending" && (
                  <>
                    <RowAction path={`/admin/events/${e.id}`} body={{ approve: true }} label="审核通过" variant="green" confirm={`确认「${e.title}」审核通过并上架？`} />
                    <RowAction path={`/admin/events/${e.id}`} body={{ approve: false }} label="驳回" variant="danger" prompt="请填写驳回原因（将通知赛事方）" />
                  </>
                )}
                {e.status === "published" && (
                  <>
                    <RowAction path={`/admin/events/${e.id}`} method="PATCH" body={{ featured: !e.featured }} label={e.featured ? "取消推荐" : "设为推荐"} />
                    <RowAction path={`/admin/events/${e.id}`} method="PATCH" body={{ status: "offline" }} label="强制下架" variant="danger" confirm="确定下架该赛事？" />
                  </>
                )}
                {e.status === "offline" && <RowAction path={`/admin/events/${e.id}`} method="PATCH" body={{ status: "published" }} label="重新上架" />}
                <Link href={`/events/${e.id}`} target="_blank" className="flex h-7 items-center rounded-md px-2.5 text-xs text-blue-500 ring-1 ring-blue-100 hover:bg-blue-50">
                  预览
                </Link>
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
