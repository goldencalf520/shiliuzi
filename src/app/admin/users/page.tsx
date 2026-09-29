import { getCurrentUser } from "@/server/auth";
import { adminUsers } from "@/server/services/admin";
import { FilterTabs, SearchForm, Table, Td } from "@/components/admin/ui";
import { RowAction } from "@/components/admin/actions";
import { Avatar, Badge } from "@/components/ui";
import { fmt, maskName, maskPhone, yuan } from "@/shared/format";

export const metadata = { title: "用户管理" };

export default async function AdminUsers({ searchParams }: { searchParams: Promise<{ q?: string; role?: string }> }) {
  const sp = await searchParams;
  const me = await getCurrentUser();
  const rows = await adminUsers(sp);
  return (
    <div>
      <FilterTabs
        value={sp.role ?? ""}
        items={[
          { value: "", label: "全部用户", href: "/admin/users" },
          { value: "verified", label: "已实名", href: "/admin/users?role=verified" },
          { value: "admin", label: "管理员", href: "/admin/users?role=admin" },
          { value: "banned", label: "已封禁", href: "/admin/users?role=banned" },
        ]}
      />
      <SearchForm action="/admin/users" placeholder="搜索昵称 / 手机号 / 实名" defaultValue={sp.q} hidden={{ role: sp.role }} />
      <Table head={["用户", "手机号", "实名", "等级/积分", "消费", "城市", "注册时间", "状态", "操作"]} empty={rows.length === 0}>
        {rows.map(({ user: u, orders }) => (
          <tr key={u.id} className="hover:bg-gray-50/60">
            <Td>
              <div className="flex items-center gap-2">
                <Avatar name={u.nickname} src={u.avatar} size={32} />
                <span className="font-semibold">{u.nickname}</span>
                {u.role === "admin" && <Badge tone="purple">管理员</Badge>}
              </div>
            </Td>
            <Td>{maskPhone(u.phone)}</Td>
            <Td>{u.realName ? <span>{maskName(u.realName)} <Badge tone="green">已实名</Badge></span> : <span className="text-muted">未实名</span>}</Td>
            <Td>
              Lv.{u.level} · {u.points}
            </Td>
            <Td>
              {orders.n} 单 · ¥{yuan(orders.amount, 0)}
            </Td>
            <Td>{u.city}</Td>
            <Td className="text-xs text-muted">{fmt(u.createdAt, "YYYY-MM-DD")}</Td>
            <Td>{u.bannedAt ? <Badge tone="gray">已封禁</Badge> : <Badge tone="green">正常</Badge>}</Td>
            <Td>
              {u.id !== me?.id && (
                <div className="flex gap-1.5">
                  {u.bannedAt ? (
                    <RowAction path={`/admin/users/${u.id}`} method="PATCH" body={{ banned: false }} label="解封" />
                  ) : (
                    <RowAction path={`/admin/users/${u.id}`} method="PATCH" body={{ banned: true }} label="封禁" variant="danger" confirm={`确定封禁「${u.nickname}」？封禁后将无法登录`} />
                  )}
                  <RowAction path={`/admin/users/${u.id}`} method="PATCH" body={{ role: u.role === "admin" ? "user" : "admin" }} label={u.role === "admin" ? "取消管理员" : "设为管理员"} confirm="确定修改该用户角色？" />
                </div>
              )}
            </Td>
          </tr>
        ))}
      </Table>
    </div>
  );
}
