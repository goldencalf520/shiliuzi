import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, CircleDollarSign, Clock3, Gift, Headphones, Home, ReceiptText, Trophy, UserRound } from "lucide-react";
import { pageUser } from "@/server/auth";
import { getOrderDetail } from "@/server/services/orders";
import { NavBar } from "@/components/client";
import { Mascot } from "@/components/mascot";
import { btnClass, cn } from "@/components/ui";
import { fmt, yuan } from "@/shared/format";

export const metadata = { title: "支付成功" };

export default async function PaySuccessPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await pageUser(`/orders/${id}/success`);
  const d = await getOrderDetail(id, { userId: user.id });
  if (!d) notFound();
  const { order: o, event: ev, holders, tickets, items } = d;
  const ticket = tickets.find((t) => t.status === "unused");
  return (
    <div className="pb-10">
      <NavBar title="支付成功" backHref="/ticketing" />
      <div className="relative overflow-hidden bg-brand-gradient px-6 pt-6 pb-16 text-white [&>p]:max-w-[62%]">
        <p className="text-[30px] font-black italic">支付成功!</p>
        <p className="mt-1 text-sm opacity-90">{o.kind === "event" ? "感谢支持石榴籽杯 · 一起热爱运动 ♥" : "感谢支持石榴籽好物 ♥"}</p>
        <Mascot size={104} mood="wink" className="absolute top-3 right-2" />
      </div>
      <div className="relative z-10 -mt-10 space-y-3 px-3">
        <div className="rounded-card bg-white p-5 shadow-card">
          <div className="flex flex-col items-center">
            <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-400 text-2xl text-white">✓</span>
            <p className="mt-2 text-[20px] font-bold">支付成功</p>
            <p className="text-xs text-muted">{o.auditStatus === "pending" ? "报名资质审核中，结果将通过消息通知您" : o.kind === "event" ? "订单已支付完成，期待与你赛场相见！" : "订单已支付，商家将尽快处理"}</p>
          </div>
          <dl className="mt-4 space-y-2.5 rounded-xl bg-gray-50 p-3.5 text-[13px]">
            <Row icon={<ReceiptText size={15} />} k="订单编号" v={o.orderNo} />
            <Row icon={<CircleDollarSign size={15} />} k="支付金额" v={<span className="font-bold text-brand-500">¥{yuan(o.payAmount)}</span>} />
            <Row icon={<Clock3 size={15} />} k="支付时间" v={fmt(o.paidAt, "YYYY-MM-DD HH:mm:ss")} />
            {holders.length > 0 && <Row icon={<UserRound size={15} />} k="参赛人 / 购票人" v={holders.map((h) => h.name).join("、")} />}
            {ev && <Row icon={<Trophy size={15} />} k="赛事名称" v={ev.title} />}
            {items.length > 0 && <Row icon={<Trophy size={15} />} k="商品" v={items.map((i) => i.title).join("、")} />}
          </dl>
          {o.kind === "event" && (
            <Link href="/me/coupons" className="mt-3 flex items-center gap-3 rounded-xl bg-brand-50 p-3">
              <Gift className="text-brand-500" />
              <div className="flex-1">
                <p className="text-[14px] font-semibold">
                  已为你发放 <span className="text-brand-500">1</span> 张票根福利券
                </p>
                <p className="text-[11px] text-muted">凭票根可享合作商家专属优惠，快去使用吧～</p>
              </div>
              <ChevronRight size={16} className="text-brand-300" />
            </Link>
          )}
          <div className="mt-4 space-y-2.5">
            {ticket && (
              <Link href={`/tickets/${ticket.code}`} className={cn(btnClass("primary", "lg"), "w-full")}>
                {o.kind === "mall" ? "查看自提码" : "查看电子票"}
              </Link>
            )}
            <Link href={`/orders/${o.id}`} className={cn(btnClass("outline", "lg"), "w-full")}>
              查看订单
            </Link>
            <Link href="/ticketing" className="flex items-center justify-center gap-1 pt-1 text-[13px] text-muted">
              <Home size={14} /> 返回首页
            </Link>
          </div>
        </div>
        <a href="tel:4008888888" className="flex items-center justify-center gap-1 text-xs text-muted">
          <Headphones size={13} /> 联系客服
        </a>
      </div>
    </div>
  );
}

function Row({ icon, k, v }: { icon: React.ReactNode; k: string; v: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-400">{icon}</span>
      <dt className="shrink-0 text-muted">{k}</dt>
      <dd className="ml-auto truncate text-right">{v}</dd>
    </div>
  );
}
