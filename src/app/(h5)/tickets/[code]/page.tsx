import Link from "next/link";
import { notFound } from "next/navigation";
import { CalendarClock, ChevronRight, CircleHelp, Clock3, Hash, Headphones, MapPin, Navigation, Share2, ShieldAlert, Ticket, Trophy, UserRound, Armchair, DoorOpen } from "lucide-react";
import { pageUser } from "@/server/auth";
import { getTicketByCode } from "@/server/services/tickets";
import { NavBar } from "@/components/client";
import { TicketQr } from "@/components/ticket-qr";
import { ShareButton } from "@/components/event-client";
import { Logo, Mascot } from "@/components/mascot";
import { Badge, cn } from "@/components/ui";
import { fmt, maskName } from "@/shared/format";

export const metadata = { title: "电子票" };

export default async function TicketPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const user = await pageUser(`/tickets/${code}`);
  const d = await getTicketByCode(code, user.id);
  if (!d) notFound();
  const { ticket: t, event: ev, org } = d;
  const pickup = t.kind === "pickup";

  if (t.status === "used") {
    return (
      <div className="pb-10">
        <NavBar title={pickup ? "自提凭证" : "电子票"} tone="brand" />
        <div className="relative bg-brand-gradient px-5 pt-2 pb-16 text-white">
          <div className="flex items-center gap-3">
            <Mascot size={88} mood="cheer" />
            <div>
              <p className="text-[30px] font-black italic">石榴籽</p>
              <p className="text-xs opacity-90">爱我石榴籽 · 一起向未来</p>
            </div>
          </div>
        </div>
        <div className="relative -mt-12 px-3">
          <div className="rounded-card bg-white p-5 shadow-card">
            <div className="flex flex-col items-center">
              <span className="rounded-full bg-emerald-100 px-5 py-1.5 text-[22px] font-bold text-emerald-600">✓ 已核销</span>
              <p className="mt-2 text-[13px] text-muted">{pickup ? "商品已领取，感谢支持！" : "欢迎入场，祝你观赛愉快！"}</p>
              <p className="mt-4 text-[17px] font-bold">{t.title}</p>
              <p className="text-[13px] text-muted">{t.typeName}</p>
              <div className="relative mt-4 flex h-[180px] w-[180px] items-center justify-center rounded-2xl bg-gray-50 ring-1 ring-emerald-200">
                <div className="absolute inset-4 opacity-20 [background:repeating-conic-gradient(#111_0_25%,transparent_0_50%)_0_0/16px_16px]" />
                <span className="relative flex h-28 w-28 flex-col items-center justify-center rounded-full bg-emerald-500/90 text-white shadow-lg">
                  <span className="text-3xl">✓</span>
                  <span className="text-lg font-bold">已核销</span>
                </span>
              </div>
            </div>
            <div className="mt-4 grid grid-cols-2 divide-x divide-emerald-100 rounded-xl bg-emerald-50 py-3 text-center text-[13px]">
              <div>
                <p className="text-muted">核销时间</p>
                <p className="mt-0.5 font-semibold text-emerald-700">{fmt(t.usedAt, "YYYY-MM-DD HH:mm:ss")}</p>
              </div>
              <div>
                <p className="text-muted">{pickup ? "核销门店" : "核销闸机"}</p>
                <p className="mt-0.5 font-semibold text-emerald-700">{t.usedGate ?? "—"}</p>
              </div>
            </div>
            <dl className="mt-3 space-y-2.5 text-[13px]">
              <Line icon={<UserRound size={15} />} k="持票人" v={maskName(t.holderName)} />
              <Line icon={<Ticket size={15} />} k="票种" v={t.typeName} />
              {t.seat && <Line icon={<Armchair size={15} />} k="区域/座位" v={t.seat} />}
              <Line icon={<Hash size={15} />} k="票号" v={t.code} />
            </dl>
            {ev && (
              <div className="mt-4 grid grid-cols-2 gap-2">
                <ShareButton title={`我参加了${ev.title}`} className="flex h-10 items-center justify-center gap-1 rounded-full border border-gray-200 text-[13px]">
                  <Share2 size={15} /> 分享电子票
                </ShareButton>
                <Link href={`/events/${ev.id}`} className="flex h-10 items-center justify-center rounded-full bg-brand-50 text-[13px] text-brand-600">
                  再次购买
                </Link>
              </div>
            )}
          </div>
          <Help />
        </div>
      </div>
    );
  }

  const expired = t.status === "expired" || t.status === "refunded";
  if (expired) {
    return (
      <div className="pb-10">
        <NavBar title={pickup ? "自提凭证" : "电子票"} home />
        <div className="space-y-3 px-3 pt-2">
          <div className="relative rounded-card bg-gray-100 p-5 grayscale-[0.4]">
            <span className="absolute top-4 right-4 rounded-full bg-gray-300 px-3 py-1 text-[13px] text-white">{t.status === "refunded" ? "已退款" : "已过期"}</span>
            <Logo />
            <p className="mt-3 text-[20px] font-bold text-gray-700">{t.title}</p>
            <div className="mt-3 space-y-1.5 text-[13px] text-gray-500">
              {ev && (
                <p className="flex items-center gap-2">
                  <CalendarClock size={15} /> {fmt(ev.startAt, "YYYY.MM.DD（W）HH:mm")}
                </p>
              )}
              {ev && (
                <p className="flex items-center gap-2">
                  <MapPin size={15} /> {ev.venue}
                </p>
              )}
              <p className="flex items-center gap-2">
                <Ticket size={15} /> {t.typeName} 1 张
              </p>
            </div>
            <div className="my-4 border-t border-dashed border-gray-300" />
            <div className="flex flex-col items-center">
              <div className="relative flex h-40 w-40 items-center justify-center rounded-xl bg-white/70">
                <div className="absolute inset-4 opacity-15 [background:repeating-conic-gradient(#111_0_25%,transparent_0_50%)_0_0/14px_14px]" />
                <span className="relative flex h-24 w-24 flex-col items-center justify-center rounded-full bg-gray-500/80 text-white">
                  <span className="text-2xl">✕</span>
                  {t.status === "refunded" ? "已退款" : "已过期"}
                </span>
              </div>
            </div>
          </div>
          <div className="rounded-card bg-brand-50 p-4">
            <p className="flex items-center gap-2 font-semibold text-brand-600">
              <Clock3 size={17} /> {t.status === "refunded" ? "该票证对应订单已退款，不可使用" : "该票证已超过入场时间，不可继续使用"}
            </p>
            <p className="mt-1 pl-6 text-[13px] text-muted">如有疑问，请联系主办方或申请帮助。</p>
          </div>
          <div className="rounded-card bg-white shadow-card">
            {org && (
              <a href={`tel:${org.contactPhone}`} className="flex items-center gap-3 border-b border-line p-4">
                <UserRound className="text-brand-500" />
                <div className="flex-1">
                  <p className="font-semibold">联系主办方</p>
                  <p className="text-xs text-muted">咨询活动详情、票务问题</p>
                </div>
                <ChevronRight size={16} className="text-gray-300" />
              </a>
            )}
            <a href="tel:4008888888" className="flex items-center gap-3 p-4">
              <CircleHelp className="text-brand-500" />
              <div className="flex-1">
                <p className="font-semibold">申请帮助</p>
                <p className="text-xs text-muted">提交问题，获取协助与支持</p>
              </div>
              <ChevronRight size={16} className="text-gray-300" />
            </a>
          </div>
        </div>
      </div>
    );
  }

  // unused → show QR
  return (
    <div className="pb-10">
      <NavBar title={pickup ? "自提凭证" : "电子票"} />
      <p className="flex items-center justify-center gap-1 py-2 text-[13px] text-brand-500">
        <Clock3 size={14} /> {pickup ? "到店自提时请出示本二维码" : "入场时请出示本二维码"}
      </p>
      <div className="px-3">
        <div className="relative overflow-hidden rounded-card bg-brand-gradient p-3 pt-4 shadow-float">
          <div className="flex items-center gap-2 px-1 text-white">
            <Mascot size={46} />
            <p className="line-clamp-2 flex-1 text-[17px] leading-snug font-bold">{t.title}</p>
            <Badge tone="orange" className="bg-white">
              待核销
            </Badge>
          </div>
          <div className="mt-3 rounded-2xl bg-white px-4 pt-4 pb-3">
            <p className="mb-3 text-center text-xs text-muted">◆ {pickup ? `请在 ${fmt(t.validUntil, "MM月DD日")} 前到店领取` : "请在入场时间内到场，过时可能无法入场"} ◆</p>
            <TicketQr code={t.code} />
            <div className="relative my-4">
              <div className="absolute top-1/2 -left-7 h-5 w-5 -translate-y-1/2 rounded-full bg-brand-500" />
              <div className="absolute top-1/2 -right-7 h-5 w-5 -translate-y-1/2 rounded-full bg-brand-500" />
              <div className="border-t border-dashed border-gray-200" />
            </div>
            <div className="grid grid-cols-2 gap-x-3 gap-y-3 text-[13px]">
              <Info icon={<UserRound size={15} />} k={pickup ? "提货人" : "姓名"} v={maskName(t.holderName)} />
              <Info icon={<Ticket size={15} />} k={pickup ? "类型" : "票种"} v={t.typeName} />
              {!pickup && <Info icon={<Trophy size={15} />} k="场次" v={t.session ?? "—"} />}
              {!pickup && <Info icon={<Armchair size={15} />} k="座位" v={t.seat ?? "自由入座"} />}
              <Info icon={<DoorOpen size={15} />} k={pickup ? "有效期至" : "入场时间"} v={pickup ? fmt(t.validUntil, "YYYY-MM-DD") : fmt(t.validFrom, "YYYY-MM-DD（W）HH:mm")} />
              <Info icon={<Hash size={15} />} k="票号" v={t.code} />
            </div>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-card bg-brand-50 p-3.5">
          <ShieldAlert className="shrink-0 text-brand-500" />
          <div>
            <p className="text-[14px] font-semibold text-brand-600">本票仅限本人使用，转发无效</p>
            <p className="text-xs text-muted">请勿转让或截图给他人，主办方有权拒绝入场</p>
          </div>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2">
          <a
            href={ev ? `https://uri.amap.com/search?keyword=${encodeURIComponent(ev.venue ?? "")}&city=${encodeURIComponent(ev.city ?? "")}` : "#"}
            target="_blank"
            rel="noreferrer"
            className="rounded-card bg-white p-3 shadow-card"
          >
            <Navigation size={18} className="text-brand-500" />
            <p className="mt-1 text-[13px] font-semibold">导航</p>
            <p className="text-[11px] text-muted">查看场馆位置</p>
          </a>
          <a href={`tel:${org?.contactPhone ?? "4008888888"}`} className="rounded-card bg-white p-3 shadow-card">
            <Headphones size={18} className="text-brand-500" />
            <p className="mt-1 text-[13px] font-semibold">联系{pickup ? "商家" : "主办方"}</p>
            <p className="text-[11px] text-muted">咨询相关问题</p>
          </a>
          <Link href={`/orders/${t.orderId}`} className="rounded-card bg-white p-3 shadow-card">
            <Share2 size={18} className="text-brand-500" />
            <p className="mt-1 text-[13px] font-semibold">订单详情</p>
            <p className="text-[11px] text-muted">退款 / 查看订单</p>
          </Link>
        </div>
        <div className="mt-5 flex justify-center">
          <Logo />
        </div>
      </div>
    </div>
  );
}

function Info({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="flex gap-2">
      <span className="mt-0.5 text-brand-400">{icon}</span>
      <div className="min-w-0">
        <p className="text-xs text-muted">{k}</p>
        <p className={cn("font-medium break-all")}>{v}</p>
      </div>
    </div>
  );
}

function Line({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-gray-400">{icon}</span>
      <dt className="text-muted">{k}</dt>
      <dd className="ml-auto">{v}</dd>
    </div>
  );
}

function Help() {
  return (
    <a href="tel:4008888888" className="mt-3 flex items-center gap-3 rounded-card bg-brand-50 p-3 ring-1 ring-brand-100">
      <Mascot size={40} />
      <div className="flex-1">
        <p className="text-[14px] font-semibold">
          有问题？<span className="text-brand-500">联系客服小籽</span>
        </p>
        <p className="text-xs text-muted">7×24小时为你服务</p>
      </div>
      <ChevronRight size={16} className="text-brand-300" />
    </a>
  );
}
