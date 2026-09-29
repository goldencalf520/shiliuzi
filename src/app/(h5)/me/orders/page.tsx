import Link from "next/link";
import { pageUser } from "@/server/auth";
import { listMyOrders } from "@/server/services/orders";
import { NavBar, Tabs } from "@/components/client";
import { Badge, Empty, Img, LinkButton, Price } from "@/components/ui";
import { ORDER_STATUS, type OrderStatus } from "@/shared/constants";
import { fmt } from "@/shared/format";

export const metadata = { title: "我的订单" };

const TONE: Record<string, "orange" | "green" | "gray" | "purple" | "blue"> = { pending: "orange", paid: "green", shipped: "blue", completed: "gray", cancelled: "gray", refunding: "purple", refunded: "gray" };

export default async function MyOrdersPage({ searchParams }: { searchParams: Promise<{ kind?: string; status?: string }> }) {
  const sp = await searchParams;
  const user = await pageUser("/me/orders");
  const kind = sp.kind === "event" || sp.kind === "mall" ? sp.kind : undefined;
  const rows = await listMyOrders(user.id, kind, sp.status);
  const q = (k: string | undefined, s: string | undefined) => `/me/orders?${new URLSearchParams({ ...(k ? { kind: k } : {}), ...(s ? { status: s } : {}) })}`;
  return (
    <div className="pb-8">
      <NavBar title="我的订单" />
      <div className="sticky top-12 z-20 bg-white px-2">
        <Tabs
          value={kind ?? "all"}
          items={[
            { value: "all", label: "全部", href: q(undefined, sp.status) },
            { value: "event", label: "赛事订单", href: q("event", sp.status) },
            { value: "mall", label: "商城订单", href: q("mall", sp.status) },
          ]}
        />
        <div className="no-scrollbar flex gap-2 overflow-x-auto pb-2">
          {[
            ["", "全部状态"],
            ["pending", "待支付"],
            ["paid", "已支付"],
            ["shipped", "待收货"],
            ["refund", "退款售后"],
          ].map(([s, l]) => (
            <Link key={s} href={q(kind, s || undefined)} replace className={`shrink-0 rounded-full px-3 py-1 text-xs ${(sp.status ?? "") === s ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600"}`}>
              {l}
            </Link>
          ))}
        </div>
      </div>
      <div className="space-y-3 px-3 pt-3">
        {rows.length === 0 && <Empty title="暂无订单" desc="去发现精彩赛事和好物吧" action={<LinkButton href="/events" className="w-full">去逛逛</LinkButton>} />}
        {rows.map(({ order: o, items, event: ev, ticketType: tt }) => (
          <Link key={o.id} href={`/orders/${o.id}`} className="block rounded-card bg-white p-3.5 shadow-card">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted">
                {o.kind === "event" ? "赛事订单" : "商城订单"} · {fmt(o.createdAt, "YYYY-MM-DD HH:mm")}
              </span>
              <Badge tone={TONE[o.status] ?? "gray"}>{ORDER_STATUS[o.status as OrderStatus]}</Badge>
            </div>
            {o.kind === "event" ? (
              <div className="mt-2.5 flex gap-3">
                <Img src={ev?.cover} className="h-16 w-16 shrink-0 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 font-semibold">{ev?.title}</p>
                  <p className="mt-1 text-xs text-muted">
                    {tt?.name} × {o.quantity}
                    {o.teamName && ` · ${o.teamName}`}
                  </p>
                  {o.auditStatus === "pending" && <Badge tone="orange" className="mt-1">资质审核中</Badge>}
                </div>
              </div>
            ) : (
              <div className="mt-2.5 space-y-2">
                {items.map((it) => (
                  <div key={it.id} className="flex gap-3">
                    <Img src={it.image} className="h-14 w-14 shrink-0 rounded-xl" />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-[14px]">{it.title}</p>
                      <p className="text-xs text-muted">
                        {it.spec} × {it.qty}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="mt-2.5 flex items-center justify-end gap-2 border-t border-line pt-2.5 text-[13px]">
              实付 <Price cents={o.payAmount} size="sm" />
              {o.status === "pending" && <span className="ml-2 rounded-full bg-brand-gradient px-3 py-1 text-xs text-white">去支付</span>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
