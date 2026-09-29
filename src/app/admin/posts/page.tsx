import Link from "next/link";
import { adminPosts } from "@/server/services/admin";
import { FilterTabs, SearchForm, Table, Td } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { Badge, Img } from "@/components/ui";
import { POST_KINDS, type PostKind } from "@/shared/constants";
import { fmt } from "@/shared/format";

export const metadata = { title: "社区内容审核" };

export default async function AdminPosts({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const sp = await searchParams;
  const rows = await adminPosts(sp);
  return (
    <div>
      <FilterTabs
        value={sp.status ?? ""}
        items={[
          { value: "", label: "全部", href: "/admin/posts" },
          { value: "normal", label: "正常展示", href: "/admin/posts?status=normal" },
          { value: "hidden", label: "已隐藏", href: "/admin/posts?status=hidden" },
        ]}
      />
      <SearchForm action="/admin/posts" placeholder="搜索内容关键词" defaultValue={sp.q} hidden={{ status: sp.status }} />
      <Table head={["内容", "类型", "作者", "互动", "发布时间", "状态", "操作"]} empty={rows.length === 0}>
        {rows.map(({ post: p, author }) => (
          <tr key={p.id} className="hover:bg-gray-50/60">
            <Td>
              <div className="flex items-center gap-3">
                {p.images[0] && <Img src={p.images[0]} className="h-12 w-12 shrink-0 rounded-lg" />}
                <div className="min-w-0">
                  <p className="line-clamp-2 max-w-[360px]">{p.content}</p>
                  <p className="text-xs text-blue-500">{p.topics.map((t) => `#${t}`).join(" ")}</p>
                </div>
              </div>
            </Td>
            <Td>
              <Badge tone={p.kind === "buddy" ? "orange" : "blue"}>{POST_KINDS[p.kind as PostKind]}</Badge>
              {p.pinned && <Badge tone="brand" className="ml-1">置顶</Badge>}
            </Td>
            <Td>{author.nickname}</Td>
            <Td className="text-xs text-muted">
              赞 {p.likes} · 评 {p.comments} · 藏 {p.favorites}
            </Td>
            <Td className="text-xs whitespace-nowrap text-muted">{fmt(p.createdAt, "MM-DD HH:mm")}</Td>
            <Td>{p.status === "normal" ? <Badge tone="green">正常</Badge> : <Badge tone="gray">已隐藏</Badge>}</Td>
            <Td>
              <div className="flex gap-1.5">
                {p.status === "normal" ? (
                  <RowAction path={`/admin/posts/${p.id}`} method="PATCH" body={{ status: "hidden" }} label="隐藏" variant="danger" prompt="请填写隐藏原因（将通知作者）" />
                ) : (
                  <RowAction path={`/admin/posts/${p.id}`} method="PATCH" body={{ status: "normal" }} label="恢复" />
                )}
                <RowAction path={`/admin/posts/${p.id}`} method="PATCH" body={{ pinned: !p.pinned }} label={p.pinned ? "取消置顶" : "置顶"} />
                {p.status === "normal" && (
                  <Link href={`/community/${p.id}`} target="_blank" className="flex h-7 items-center rounded-md px-2.5 text-xs text-blue-500 ring-1 ring-blue-100">
                    查看
                  </Link>
                )}
              </div>
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
