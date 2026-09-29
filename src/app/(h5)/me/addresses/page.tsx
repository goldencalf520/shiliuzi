import { pageUser } from "@/server/auth";
import { listAddresses } from "@/server/services/users";
import { NavBar, ApiButton } from "@/components/client";
import { AddressEditor } from "@/components/address-editor";
import { Badge, Empty } from "@/components/ui";
import { maskPhone } from "@/shared/format";

export const metadata = { title: "收货地址" };

export default async function AddressesPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await pageUser("/me/addresses");
  const list = await listAddresses(user.id);
  return (
    <div className="pb-28">
      <NavBar title="收货地址" />
      <div className="space-y-2.5 px-3 pt-2">
        {list.length === 0 && <Empty title="暂无收货地址" />}
        {list.map((a) => (
          <div key={a.id} className="rounded-card bg-white p-4 shadow-card">
            <p className="flex items-center gap-2 font-semibold">
              {a.name} <span className="font-normal text-muted">{maskPhone(a.phone)}</span>
              {a.isDefault && <Badge tone="brand">默认</Badge>}
            </p>
            <p className="mt-1 text-[13px] text-gray-600">
              {a.region} {a.detail}
            </p>
            <div className="mt-3 flex justify-end gap-2">
              <AddressEditor initial={{ id: a.id, name: a.name, phone: a.phone, region: a.region, detail: a.detail, isDefault: a.isDefault }} label="编辑" />
              <ApiButton path={`/addresses/${a.id}`} method="DELETE" variant="ghost" size="sm" confirmText="确定删除该地址吗？" success="已删除">
                删除
              </ApiButton>
            </div>
          </div>
        ))}
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5">
        <AddressEditor label="新增收货地址" block next={next} />
      </div>
    </div>
  );
}
