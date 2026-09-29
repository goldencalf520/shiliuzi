import { Empty, LinkButton } from "@/components/ui";
import { NavBar } from "@/components/client";

export const metadata = { title: "无权访问" };

export default function Forbidden() {
  return (
    <div>
      <NavBar title="无权访问" />
      <Empty mood="sad" title="需要平台管理员权限" desc="请使用管理员账号登录（演示账号 13800000000）" action={<LinkButton href="/login?next=/admin" className="w-full">切换账号</LinkButton>} />
    </div>
  );
}
