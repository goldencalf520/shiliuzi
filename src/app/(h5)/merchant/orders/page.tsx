import { pageOrg } from "@/server/auth";
import { merchantOrders } from "@/server/services/merchant";
import { NavBar, Tabs } from "@/components/client";
import { MerchantOrderActions } from "@/components/merchant-client";
import { Badge, Empty, Img, Price } from "@/components/ui";
import { MerchantTabBar } from "@/components/tabbar";
import { DELIVERY, ORDER_STATUS, type Delivery, type OrderStatus } from "@/shared/constants";
import { fmt, maskPhone } from "@/shared/format";

export const metadata = { title: "订单管理" };

export default async function MerchantOrders({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const { status } = await searchParams;
  const { org } = await pageOrg("merchant", "/merchant/orders");
  const rows = await merchantOrders(org.id, status);
  return (
    <div className="pb-4">
      <NavBar title="订单管理" tone="brand" back={false} />
      <div className="sticky top-12 z-20 bg-white px-2">
        <Tabs
          value={status ?? "all"}
          items={[
            { value: "all", label: "全部", href: "/merchant/orders" },
            { value: "paid", label: "待处理", href: "/merchant/orders?status=paid" },
            { value: "toship", label: "待发货", href: "/merchant/orders?status=toship" },
            { value: "pickup", label: "待自提", href: "/merchant/orders?status=pickup" },
            { value: "refunding", label: "售后", href: "/merchant/orders?status=refunding" },
            { value: "completed", label: "已完成", href: "/merchant/orders?status=completed" },
          ]}
        />
      </div>
      <div className="space-y-2.5 px-3 pt-3">
        {rows.length === 0 && <Empty title="暂无订单" />}
        {rows.map(({ order: o, buyer, items }) => (
          <div key={o.id} className="rounded-card bg-white p-3.5 shadow-card">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-muted">{o.orderNo}</span>
              <Badge tone="blue">{DELIVERY[(o.delivery ?? "express") as Delivery]}</Badge>
              <Badge tone={o.status === "paid" ? "orange" : o.status === "refunding" ? "purple" : "gray"} className="ml-auto">
                {ORDER_STATUS[o.status as OrderStatus]}
              </Badge>
            </div>
            {items.map((it) => (
              <div key={it.id} className="mt-2 flex gap-3">
                <Img src={it.image} className="h-14 w-14 rounded-lg" />
                <div className="min-w-0 flex-1 text-[13px]">
                  <p className="line-clamp-1">{it.title}</p>
                  <p className="text-xs text-muted">
                    {it.spec} × {it.qty}
                  </p>
                </div>
              </div>
            ))}
            <p className="mt-2 text-xs text-muted">
              买家：{buyer.nickname} {maskPhone(buyer.phone)} · 下单 {fmt(o.createdAt, "MM-DD HH:mm")}
            </p>
            {o.address && (
              <p className="text-xs text-muted">
                收货：{o.address.name} {o.address.region}
                {o.address.detail}
              </p>
            )}
            {o.trackingNo && <p className="text-xs text-muted">运单号：{o.trackingNo}</p>}
            <div className="mt-2 flex items-center justify-between border-t border-line pt-2">
              <span className="text-[13px]">
                实收 <Price cents={o.payAmount} size="sm" />
              </span>
              <MerchantOrderActions orderId={o.id} status={o.status} delivery={o.delivery ?? "express"} />
            </div>
          </div>
        ))}
      </div>
      <MerchantTabBar active="orders" />
    </div>
  );
}
