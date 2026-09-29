import Link from "next/link";
import { notFound } from "next/navigation";
import { Building2, ChevronRight, Clock3, Copy, CreditCard, Hash, Headphones, MapPin, Package, ReceiptText, ShoppingBag, Ticket, Trophy, UserRound } from "lucide-react";
import { pageUser, getApprovedOrg } from "@/server/auth";
import { getOrderDetail, refundQuote } from "@/server/services/orders";
import { NavBar } from "@/components/client";
import { PayPanel } from "@/components/booking";
import { OrderActions, CopyText } from "@/components/order-client";
import { Badge, Card, Img, Price, cn } from "@/components/ui";
import { Mascot } from "@/components/mascot";
import { AUDIT_STATUS, DELIVERY, ORDER_STATUS, TICKET_STATUS, type AuditStatus, type Delivery, type OrderStatus, type TicketStatus } from "@/shared/constants";
import { describeRefund } from "@/shared/event";
import { fmt, maskName, maskPhone, yuan } from "@/shared/format";

export const metadata = { title: "订单详情" };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ pay?: string }> }) {
  const id = Number((await params).id);
  const { pay } = await searchParams;
  const user = await pageUser(`/orders/${id}`);
  const d = Number.isInteger(id) ? await getOrderDetail(id, { userId: user.id }) : null;
  if (!d) notFound();
  const { order: o, event: ev, ticketType: tt, holders, tickets, items, org } = d;
  const status = o.status as OrderStatus;
  const pending = status === "pending";
  const quote = status === "paid" ? await refundQuote(o) : null;
  void getApprovedOrg;

  const hero =
    pending
      ? { bg: "from-amber-400 to-orange-400", title: "待支付", sub: "请在倒计时结束前完成支付，超时订单将自动取消" }
      : status === "paid" && o.kind === "event"
        ? o.auditStatus === "pending"
          ? { bg: "from-sky-400 to-blue-500", title: "报名审核中", sub: "报名名额已为您锁定，主办方将尽快完成资质审核" }
          : { bg: "from-emerald-400 to-green-500", title: o.auditStatus === "approved" ? "报名成功" : "支付成功", sub: "电子票已生成，请按时参赛/入场" }
        : status === "cancelled"
          ? { bg: "from-gray-400 to-gray-500", title: "已取消", sub: "订单已取消，名额与优惠券已释放" }
          : status === "refunding"
            ? { bg: "from-violet-400 to-purple-500", title: "退款处理中", sub: `预计退款 ¥${yuan(o.refundAmount)}，等待商家/主办方处理` }
            : status === "refunded"
              ? { bg: "from-gray-400 to-slate-500", title: "已退款", sub: `已退款 ¥${yuan(o.refundAmount)}，将原路退回` }
              : { bg: "from-emerald-400 to-green-500", title: ORDER_STATUS[status], sub: o.kind === "mall" ? (o.delivery === "pickup" ? "请凭自提码到店领取" : "商品正在路上") : "感谢参与" };

  return (
    <div className={pending ? "pb-28" : "pb-10"}>
      <NavBar title="订单详情" />
      <div className="space-y-3 px-3 pt-2">
        <div className={cn("relative overflow-hidden rounded-card bg-gradient-to-r p-4 text-white", hero.bg)}>
          <p className="text-xs opacity-90">订单状态</p>
          <p className="mt-0.5 text-[24px] font-bold">{hero.title}</p>
          <p className="mt-1 max-w-[70%] text-xs opacity-90">{hero.sub}</p>
          <Mascot size={96} mood={status === "cancelled" || status === "refunded" ? "sad" : "happy"} className="absolute -right-2 -bottom-3" />
        </div>

        {o.kind === "event" && ev && (
          <Link href={`/events/${ev.id}`} className="flex gap-3 rounded-card bg-white p-3 shadow-card">
            <Img src={ev.cover} className="h-16 w-16 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-1 font-bold">{ev.title}</p>
              <p className="mt-1 text-xs text-muted">{fmt(ev.startAt, "YYYY.MM.DD HH:mm")} 开始</p>
              <p className="truncate text-xs text-muted">{ev.city?.replace("市", "")} · {ev.venue}</p>
            </div>
            <ChevronRight size={16} className="self-center text-gray-300" />
          </Link>
        )}

        <Card className="p-4">
          <h3 className="mb-2 flex items-center gap-2 font-bold">
            <span className="h-4 w-1 rounded-full bg-brand-500" /> 订单信息
          </h3>
          <dl className="space-y-2.5 text-[13px]">
            <Row icon={<Hash size={15} />} label="订单号" value={<CopyText text={o.orderNo} />} />
            {tt && <Row icon={<Ticket size={15} />} label="票种名称" value={tt.name} />}
            {o.teamName && <Row icon={<Trophy size={15} />} label="团队名称" value={o.teamName} />}
            <Row icon={<ShoppingBag size={15} />} label="购买数量" value={o.quantity} />
            <Row icon={<ReceiptText size={15} />} label="订单总额" value={`¥${yuan(o.amount)}`} />
            {o.discount > 0 && <Row icon={<ReceiptText size={15} />} label="优惠" value={<span className="text-brand-500">-¥{yuan(o.discount)}</span>} />}
            <Row icon={<CreditCard size={15} />} label={pending ? "应付金额" : "实付金额"} value={<Price cents={o.payAmount} size="sm" />} />
            <Row icon={<Clock3 size={15} />} label="创建时间" value={fmt(o.createdAt, "YYYY-MM-DD HH:mm:ss")} />
            {o.paidAt && <Row icon={<Clock3 size={15} />} label="支付时间" value={fmt(o.paidAt, "YYYY-MM-DD HH:mm:ss")} />}
            {o.paidAt && <Row icon={<CreditCard size={15} />} label="支付方式" value={<span className="text-[#07c160]">● 微信支付</span>} />}
            {o.kind === "event" && o.auditStatus !== "none" && (
              <Row
                icon={<ReceiptText size={15} />}
                label="资质审核"
                value={<Badge tone={o.auditStatus === "approved" ? "green" : o.auditStatus === "rejected" ? "gray" : "orange"}>{AUDIT_STATUS[o.auditStatus as AuditStatus]}</Badge>}
              />
            )}
            {o.auditReason && <Row icon={<ReceiptText size={15} />} label="驳回原因" value={o.auditReason} />}
            {o.remark && <Row icon={<ReceiptText size={15} />} label="备注" value={o.remark} />}
          </dl>
        </Card>

        {holders.length > 0 && (
          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-2 font-bold">
              <span className="h-4 w-1 rounded-full bg-brand-500" /> 参赛人信息（{holders.length}人）
            </h3>
            {holders.map((h) => (
              <div key={h.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0">
                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-50">{h.gender === "female" ? "👧" : "👦"}</span>
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-1.5 text-[14px] font-semibold">
                    {maskName(h.name)}
                    {h.isCaptain && <Badge tone="blue">队长</Badge>}
                  </p>
                  <p className="text-xs text-muted">证件号 {h.idNoMasked ?? "—"}</p>
                </div>
                <span className="text-xs text-muted">
                  {h.age != null && `${h.age}岁`} {h.gender && (h.gender === "male" ? "| 男" : "| 女")}
                </span>
              </div>
            ))}
          </Card>
        )}

        {items.length > 0 && (
          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-2 font-bold">
              <Building2 size={16} /> {org?.name}
            </h3>
            {items.map((it) => (
              <Link key={it.id} href={`/mall/products/${it.productId}`} className="flex gap-3 py-2">
                <Img src={it.image} className="h-16 w-16 rounded-xl" />
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-1 text-[14px]">{it.title}</p>
                  {it.spec && <p className="text-xs text-muted">规格：{it.spec}</p>}
                  <p className="mt-1 flex justify-between text-[13px]">
                    <span>¥{yuan(it.price)}</span>
                    <span className="text-muted">×{it.qty}</span>
                  </p>
                </div>
              </Link>
            ))}
            <div className="mt-2 flex items-start gap-2 rounded-xl bg-gray-50 p-3 text-[13px]">
              {o.delivery === "pickup" ? <Package size={16} className="mt-0.5 text-brand-500" /> : <MapPin size={16} className="mt-0.5 text-brand-500" />}
              <div>
                <p className="font-semibold">{DELIVERY[(o.delivery ?? "express") as Delivery]}</p>
                {o.address ? (
                  <p className="text-muted">
                    {o.address.name} {maskPhone(o.address.phone)}
                    <br />
                    {o.address.region} {o.address.detail}
                  </p>
                ) : (
                  <p className="text-muted">{org?.address}</p>
                )}
                {o.trackingNo && <p className="mt-1">运单号：{o.trackingNo}</p>}
              </div>
            </div>
          </Card>
        )}

        {tickets.length > 0 && (
          <Card className="p-4">
            <h3 className="mb-2 flex items-center gap-2 font-bold">
              <span className="h-4 w-1 rounded-full bg-brand-500" /> {o.kind === "mall" ? "自提凭证" : "电子票（eTickets）"}
            </h3>
            <div className="space-y-2">
              {tickets.map((t, i) => (
                <Link key={t.id} href={`/tickets/${t.code}`} className="flex items-center gap-3 rounded-xl bg-brand-50/50 p-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-gradient font-bold text-white">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-semibold">
                      {o.kind === "mall" ? "自提码" : `电子票 ${i + 1}`} · {maskName(t.holderName)}
                    </p>
                    <p className="truncate text-xs text-muted">票码：{t.code.replace(/(.{4})/g, "$1 ")}</p>
                  </div>
                  <Badge tone={t.status === "unused" ? "green" : "gray"}>{TICKET_STATUS[t.status as TicketStatus]}</Badge>
                  <ChevronRight size={16} className="text-gray-300" />
                </Link>
              ))}
            </div>
          </Card>
        )}

        {tt && (
          <Card className="p-4">
            <h3 className="mb-2 font-bold">🛡 退款规则摘要</h3>
            <ul className="space-y-1 text-[12px] text-gray-600">
              {describeRefund(tt.refundRule).map((l) => (
                <li key={l}>· {l}</li>
              ))}
            </ul>
          </Card>
        )}

        <div className="grid grid-cols-2 gap-2">
          <a href="tel:4008888888" className="flex items-center gap-2 rounded-card bg-white p-3.5 shadow-card">
            <Headphones size={20} className="text-brand-500" />
            <div>
              <p className="text-[13px] font-semibold">联系客服</p>
              <p className="text-[11px] text-muted">工作日 09:00-21:00</p>
            </div>
          </a>
          {org && (
            <a href={`tel:${org.contactPhone}`} className="flex items-center gap-2 rounded-card bg-white p-3.5 shadow-card">
              <UserRound size={20} className="text-brand-500" />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold">{org.name}</p>
                <p className="text-[11px] text-muted">{o.kind === "event" ? "主办方" : "商家"}</p>
              </div>
            </a>
          )}
        </div>

        {!pending && (
          <OrderActions
            orderId={o.id}
            kind={o.kind as "event" | "mall"}
            status={status}
            refund={quote}
            firstTicket={tickets.find((t) => t.status === "unused")?.code}
            eventId={ev?.id}
          />
        )}
      </div>
      {pending && <PayPanel orderId={o.id} amount={o.payAmount} expireAt={o.expireAt?.toISOString() ?? null} payee={org?.name ?? "石榴籽"} autoOpen={pay === "1"} kind={o.kind as "event" | "mall"} />}
    </div>
  );
}

function Row({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-400">{icon}</span>
      <dt className="text-muted">{label}</dt>
      <dd className="ml-auto text-right font-medium">{value}</dd>
    </div>
  );
}
