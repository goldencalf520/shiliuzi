import Taro, { useDidHide, useDidShow } from "@tarojs/taro";
import { Image, Text, View } from "@tarojs/components";
import { useCallback, useEffect, useRef, useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { Button, Card, ErrorView, Icon, Loading, Mascot, cn } from "@/components/ui";
import type { EventRow, Order, Org, Ticket } from "@/lib/types";
import { fmt, maskName } from "@shared/format";

interface Data {
  ticket: Ticket;
  event: EventRow | null;
  org: Org | null;
  order: Order | null;
}

export default function TicketPage() {
  const { code } = useParams();
  const { data: d, loading, error, reload } = usePageData(() => api<Data>(`/tickets/${code}`));
  const [qr, setQr] = useState<{ png: string; expiresAt: number } | null>(null);
  const [qrErr, setQrErr] = useState<string | null>(null);
  const visible = useRef(true);

  const loadQr = useCallback(async () => {
    try {
      setQr(await api<{ png: string; expiresAt: number }>(`/tickets/${code}/qr?format=png`));
      setQrErr(null);
    } catch (e) {
      setQrErr(e instanceof Error ? e.message : "加载失败");
      reload();
    }
  }, [code, reload]);

  const unused = d?.ticket.status === "unused";
  useEffect(() => {
    if (unused) loadQr();
  }, [unused, loadQr]);
  // Refresh the QR before it expires and poll so the page flips to "已核销" right after the scan
  useEffect(() => {
    if (!unused || !qr) return;
    const t = setTimeout(loadQr, Math.max(5000, qr.expiresAt - Date.now() - 20000));
    return () => clearTimeout(t);
  }, [qr, unused, loadQr]);
  useEffect(() => {
    if (!unused) return;
    const t = setInterval(() => visible.current && reload(), 8000);
    return () => clearInterval(t);
  }, [unused, reload]);
  useDidShow(() => {
    visible.current = true;
    Taro.setKeepScreenOn({ keepScreenOn: true }).catch(() => {});
    Taro.setScreenBrightness?.({ value: 0.9 }).catch(() => {});
  });
  useDidHide(() => {
    visible.current = false;
    Taro.setKeepScreenOn({ keepScreenOn: false }).catch(() => {});
  });

  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { ticket: t, event: ev, org } = d;
  const pickup = t.kind === "pickup";
  const info = (icon: Parameters<typeof Icon>[0]["name"], k: string, v: string) => (
    <View className="mb-3 flex w-1/2 gap-2 pr-2">
      <Icon name={icon} size={15} color="#ff5c8f" className="mt-0.5" />
      <View className="min-w-0">
        <View className="text-[12px] text-muted">{k}</View>
        <View className="text-[13px] font-medium break-all">{v}</View>
      </View>
    </View>
  );

  if (t.status === "used") {
    return (
      <View className="pb-10">
        <View className="flex items-center gap-3 bg-brand-gradient px-5 pt-2 pb-16 text-white">
          <Mascot size={80} mood="cheer" />
          <View>
            <View className="text-[30px] font-black italic">石榴籽</View>
            <View className="text-[12px]">爱我石榴籽 · 一起向未来</View>
          </View>
        </View>
        <View className="relative z-10 -mt-12 px-3">
          <Card className="p-5">
            <View className="flex flex-col items-center">
              <Text className="rounded-full bg-emerald-100 px-5 py-1.5 text-[22px] font-bold text-emerald-600">✓ 已核销</Text>
              <View className="mt-2 text-[13px] text-muted">{pickup ? "商品已领取，感谢支持！" : "欢迎入场，祝你观赛愉快！"}</View>
              <View className="mt-4 text-center text-[17px] font-bold">{t.title}</View>
              <View className="text-[13px] text-muted">{t.typeName}</View>
            </View>
            <View className="mt-4 flex rounded-xl bg-emerald-50 py-3 text-center text-[13px]">
              <View className="flex-1">
                <View className="text-muted">核销时间</View>
                <View className="mt-0.5 font-semibold text-emerald-700">{fmt(t.usedAt, "MM-DD HH:mm:ss")}</View>
              </View>
              <View className="flex-1">
                <View className="text-muted">{pickup ? "核销门店" : "核销闸机"}</View>
                <View className="mt-0.5 font-semibold text-emerald-700">{t.usedGate ?? "—"}</View>
              </View>
            </View>
            <View className="mt-3 text-[13px]">
              <View className="flex justify-between py-1">
                <Text className="text-muted">持票人</Text>
                {maskName(t.holderName)}
              </View>
              {t.seat && (
                <View className="flex justify-between py-1">
                  <Text className="text-muted">区域/座位</Text>
                  {t.seat}
                </View>
              )}
              <View className="flex justify-between py-1">
                <Text className="text-muted">票号</Text>
                {t.code}
              </View>
            </View>
            {ev && (
              <Button variant="outline" className="mt-4 w-full" onClick={() => go(`/package-event/pages/detail/index?id=${ev.id}`)}>
                再次购买
              </Button>
            )}
          </Card>
        </View>
      </View>
    );
  }

  if (t.status !== "unused") {
    return (
      <View className="px-3 pt-3 pb-10">
        <View className="relative rounded-card bg-gray-100 p-5">
          <Text className="absolute top-4 right-4 rounded-full bg-gray-300 px-3 py-1 text-[13px] text-white">{t.status === "refunded" ? "已退款" : "已过期"}</Text>
          <Mascot size={44} />
          <View className="mt-3 text-[20px] font-bold text-gray-700">{t.title}</View>
          {ev && <View className="mt-3 text-[13px] text-gray-500">🕘 {fmt(ev.startAt, "YYYY.MM.DD（W）HH:mm")}</View>}
          {ev && <View className="mt-1 text-[13px] text-gray-500">📍 {ev.venue}</View>}
          <View className="mt-1 text-[13px] text-gray-500">🎫 {t.typeName} 1 张</View>
          <View className="mt-6 flex justify-center">
            <View className="flex h-24 w-24 flex-col items-center justify-center rounded-full bg-gray-500 text-white">
              <Text className="text-[24px]">✕</Text>
              {t.status === "refunded" ? "已退款" : "已过期"}
            </View>
          </View>
        </View>
        <View className="mt-3 rounded-card bg-brand-50 p-4">
          <View className="font-semibold text-brand-600">{t.status === "refunded" ? "该票证对应订单已退款，不可使用" : "该票证已超过入场时间，不可继续使用"}</View>
          <View className="mt-1 text-[13px] text-muted">如有疑问，请联系主办方或申请帮助。</View>
        </View>
        {org && (
          <Card className="mt-3 flex items-center gap-3 p-4" onClick={() => Taro.makePhoneCall({ phoneNumber: org.contactPhone }).catch(() => {})}>
            <Icon name="headphones" size={20} color="#fc2a74" />
            <View className="flex-1">
              <View className="font-semibold">联系主办方</View>
              <View className="text-[12px] text-muted">咨询活动详情、票务问题</View>
            </View>
          </Card>
        )}
      </View>
    );
  }

  return (
    <View className="px-3 pb-10">
      <View className="flex items-center justify-center gap-1 py-2 text-[13px] text-brand-500">
        <Icon name="clock-3" size={14} color="#fc2a74" /> {pickup ? "到店自提时请出示本二维码" : "入场时请出示本二维码"}
      </View>
      <View className="rounded-card bg-brand-gradient p-3 pt-4 shadow-float">
        <View className="flex items-center gap-2 px-1 text-white">
          <Mascot size={44} />
          <View className="line-clamp-2 flex-1 text-[17px] leading-snug font-bold">{t.title}</View>
          <Text className="rounded-md bg-white px-1.5 py-0.5 text-[11px] text-orange-500">待核销</Text>
        </View>
        <View className="mt-3 rounded-2xl bg-white px-4 pt-4 pb-3">
          <View className="mb-3 text-center text-[12px] text-muted">◆ {pickup ? `请在 ${fmt(t.validUntil, "MM月DD日")} 前到店领取` : "请在入场时间内到场，过时可能无法入场"} ◆</View>
          <View className="flex flex-col items-center" onClick={loadQr}>
            <View className="h-[200px] w-[200px] rounded-2xl border border-solid border-brand-200 p-2.5">{qr ? <Image src={qr.png} className="h-full w-full" /> : <View className="h-full w-full bg-gray-100" />}</View>
            <View className="mt-2 flex items-center gap-1 text-[12px] text-muted">
              <Icon name="refresh-cw" size={12} color="#8a8a93" />
              {qrErr ?? "二维码每 5 分钟自动刷新，点击可手动刷新"}
            </View>
          </View>
          <View className="my-4 border-0 border-t border-dashed border-gray-200" />
          <View className="flex flex-wrap">
            {info("user-round", pickup ? "提货人" : "姓名", maskName(t.holderName))}
            {info("ticket", pickup ? "类型" : "票种", t.typeName)}
            {!pickup && info("trophy", "场次", t.session ?? "—")}
            {!pickup && info("armchair", "座位", t.seat ?? "自由入座")}
            {info("door-open", pickup ? "有效期至" : "入场时间", pickup ? fmt(t.validUntil, "YYYY-MM-DD") : fmt(t.validFrom, "MM-DD（W）HH:mm"))}
            {info("hash", "票号", t.code)}
          </View>
        </View>
      </View>
      <View className="mt-3 flex items-center gap-3 rounded-card bg-brand-50 p-3.5">
        <Icon name="shield-alert" size={22} color="#fc2a74" />
        <View>
          <View className="text-[14px] font-semibold text-brand-600">本票仅限本人使用，转发无效</View>
          <View className="text-[12px] text-muted">请勿转让或截图给他人，主办方有权拒绝入场</View>
        </View>
      </View>
      <View className="mt-3 flex gap-2">
        {[
          {
            icon: "navigation" as const,
            t: "导航",
            s: "查看场馆位置",
            fn: () => ev?.lat && ev?.lng ? Taro.openLocation({ latitude: Number(ev.lat), longitude: Number(ev.lng), name: ev.venue ?? "", address: ev.address ?? "" }) : Taro.showToast({ title: ev?.address ?? "暂无位置", icon: "none" }),
          },
          { icon: "headphones" as const, t: pickup ? "联系商家" : "联系主办方", s: "咨询相关问题", fn: () => Taro.makePhoneCall({ phoneNumber: org?.contactPhone ?? "4008888888" }).catch(() => {}) },
          { icon: "file-text" as const, t: "订单详情", s: "退款 / 查看订单", fn: () => go(`/package-order/pages/detail/index?id=${t.orderId}`) },
        ].map((x) => (
          <View key={x.t} className={cn("flex-1 rounded-card bg-white p-3 shadow-card")} onClick={x.fn}>
            <Icon name={x.icon} size={18} color="#fc2a74" />
            <View className="mt-1 text-[13px] font-semibold">{x.t}</View>
            <View className="text-[11px] text-muted">{x.s}</View>
          </View>
        ))}
      </View>
    </View>
  );
}
