import Taro, { useShareAppMessage } from "@tarojs/taro";
import { ScrollView, Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { requireLogin } from "@/lib/session";
import { toast } from "@/lib/ui";
import { Badge, BottomBar, Button, Card, ErrorView, Icon, Img, Loading, Price, Section, Sheet, cn } from "@/components/ui";
import { PhaseBadge } from "@/components/biz";
import type { EventDetail } from "@/lib/types";
import type { IconName } from "@/components/icon-data";
import { describeRefund, isPurchasable } from "@shared/event";
import { EVENT_PHASES, REALNAME_MODES, TICKET_KINDS, type RealnameMode, type TicketKind } from "@shared/constants";
import { dayCount, fmt, fmtRange } from "@shared/format";

const GROUP_COLORS = ["from-emerald-50 to-emerald-100 text-emerald-600", "from-blue-50 to-blue-100 text-blue-600", "from-rose-50 to-rose-100 text-rose-500", "from-amber-50 to-amber-100 text-amber-600"];
const KIND_ICON: Record<string, string> = { athlete: "🏃", audience: "🎫", family: "👨‍👧", vip: "👑" };

export default function EventDetailPage() {
  const { id } = useParams();
  const [fav, setFav] = useState<boolean | null>(null);
  const [info, setInfo] = useState<string | null>(null);
  const { data: d, loading, error, reload } = usePageData(() => api<EventDetail>(`/events/${id}`));
  useShareAppMessage(() => ({ title: d?.event.title ?? "石榴籽赛事", path: `/package-event/pages/detail/index?id=${id}`, imageUrl: d?.event.cover ?? undefined }));

  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { event: ev, types, org, phase, products } = d;
  const favorited = fav ?? d.favorited;
  const athlete = types.filter((t) => t.kind === "athlete" && t.quota > 0);
  const quota = athlete.reduce((a, t) => a + t.quota, 0);
  const left = athlete.reduce((a, t) => a + t.stock, 0);
  const purchasable = isPurchasable(phase) && ev.status === "published";

  const tiles: { key: string; title: string; sub: string; icon: IconName; body: React.ReactNode }[] = [
    {
      key: "notice",
      title: "报名须知",
      sub: "参赛资格与材料",
      icon: "clipboard-list",
      body: (
        <View>
          {ev.notices.map((n, i) => (
            <View key={n} className="mb-2">
              {i + 1}. {n}
            </View>
          ))}
          {ev.realnameMode !== "none" && <View>· 本赛事要求{REALNAME_MODES[ev.realnameMode as RealnameMode]}实名认证</View>}
        </View>
      ),
    },
    {
      key: "refund",
      title: "退款规则",
      sub: "退款政策说明",
      icon: "undo-2",
      body: (
        <View>
          {types.map((t) => (
            <View key={t.id} className="mb-3">
              <View className="font-semibold">{t.name}</View>
              {describeRefund(t.refundRule).map((l) => (
                <View key={l} className="text-[13px] text-gray-600">
                  · {l}
                </View>
              ))}
            </View>
          ))}
        </View>
      ),
    },
    {
      key: "verify",
      title: "核销说明",
      sub: "入场核销流程",
      icon: "scan-line",
      body: (
        <View>
          <View className="mb-2">1. 报名/购票成功后，在「我的 - 电子票」中查看入场二维码。</View>
          <View className="mb-2">2. 二维码每 5 分钟自动刷新，截图转发无效。</View>
          <View className="mb-2">3. 入场时出示二维码及本人证件，扫码核销后入场。</View>
          <View>4. 每张电子票仅可核销一次。</View>
        </View>
      ),
    },
    {
      key: "cert",
      title: "证书说明",
      sub: "完赛证书领取",
      icon: "file-badge",
      body: (
        <View>
          <View className="mb-2">1. 赛事结束后，主办方将在 7 个工作日内录入成绩。</View>
          <View className="mb-2">2. 成绩发布后，可在「我的赛事 - 成绩证书」中查看、分享。</View>
          <View>3. 证书由石榴籽官方认证颁发，可通过编号验证真伪。</View>
        </View>
      ),
    },
  ];
  const cur = tiles.find((t) => t.key === info);

  return (
    <View className="pb-2">
      <View className="relative h-[220px]">
        <Img src={ev.cover} className="h-full w-full" />
      </View>
      <View className="relative z-10 -mt-6 px-3">
        <Card className="p-4">
          <View className="flex items-start gap-2">
            <Text className="flex-1 text-[19px] leading-snug font-bold">{ev.title}</Text>
            <PhaseBadge phase={phase} mode={ev.mode} className="mt-1" />
          </View>
          {ev.subtitle && <View className="mt-1 text-[13px] text-muted">{ev.subtitle}</View>}
          <View className="mt-2 flex flex-wrap gap-1">
            {ev.tags.map((t) => (
              <Badge key={t}># {t}</Badge>
            ))}
            {ev.realnameMode !== "none" && <Badge tone="blue">{REALNAME_MODES[ev.realnameMode as RealnameMode]}实名</Badge>}
          </View>
          <View className="mt-4 flex text-center">
            {(
              [
                { icon: "calendar-clock", label: "时间", value: fmtRange(ev.startAt, ev.endAt).replace(/^\d{4}\./, ""), sub: `共${dayCount(ev.startAt, ev.endAt)}天` },
                { icon: "map-pin", label: "地点", value: ev.venue, sub: ev.district },
                { icon: "users", label: "主办方", value: org?.name, sub: org?.verified ? "官方认证" : "" },
                { icon: "timer", label: "报名截止", value: fmt(ev.regEndAt, "MM.DD HH:mm"), sub: fmt(ev.regEndAt, "W") },
                { icon: "badge-check", label: "剩余名额", value: quota ? `${left}/${quota}` : "充足", sub: quota && left / quota < 0.3 ? "名额紧张" : "" },
              ] as { icon: IconName; label: string; value?: string | null; sub?: string | null }[]
            ).map((x, i) => (
              <View key={x.label} className={cn("flex-1 px-0.5", i && "border-0 border-l border-solid border-line")}>
                <View className="flex justify-center">
                  <Icon name={x.icon} size={18} color="#ff5c8f" />
                </View>
                <View className="mt-1 text-[11px] text-muted">{x.label}</View>
                <View className="mt-0.5 line-clamp-2 text-[11px] leading-tight font-semibold">{x.value}</View>
                <View className={cn("mt-0.5 text-[10px]", x.sub === "名额紧张" ? "text-brand-500" : "text-muted")}>{x.sub}</View>
              </View>
            ))}
          </View>
        </Card>

        {ev.groups.length > 0 && (
          <Section title="参赛组别" className="mt-3">
            <View className="flex gap-2">
              {ev.groups.map((g, i) => (
                <View key={g.code} className={cn("flex-1 rounded-xl bg-gradient-to-br p-3", GROUP_COLORS[i % GROUP_COLORS.length])}>
                  <View className="text-[22px] leading-none font-black italic">{g.code}</View>
                  <View className="mt-1.5 text-[12px] font-semibold text-ink">{g.name}</View>
                  <View className="text-[11px]">{g.ages}</View>
                </View>
              ))}
            </View>
          </Section>
        )}

        <Section title="报名 / 购票" className="mt-3">
          <ScrollView scrollX className="whitespace-nowrap" enhanced showScrollbar={false}>
            {types.map((t) => (
              <View
                key={t.id}
                className={cn("mr-2 inline-block w-[132px] rounded-xl border border-solid p-2.5 align-top whitespace-normal", t.stock <= 0 ? "border-gray-100 bg-gray-50 opacity-60" : "border-brand-100 bg-brand-50")}
                onClick={() => go(`/package-event/pages/tickets/index?id=${ev.id}&tt=${t.id}`)}
              >
                <View className="flex items-center gap-1.5">
                  <Text className="text-[18px]">{KIND_ICON[t.kind]}</Text>
                  <View className="min-w-0">
                    <View className="truncate text-[13px] font-semibold">{t.name}</View>
                    <View className="truncate text-[10px] text-muted">{t.desc || TICKET_KINDS[t.kind as TicketKind]}</View>
                  </View>
                </View>
                <View className="mt-2 flex items-center justify-between">
                  <Price cents={t.price} size="sm" suffix={t.mode === "team" ? "/队" : t.kind === "family" ? "/组" : "/人"} />
                  {t.stock <= 0 && <Text className="text-[10px] text-muted">已售罄</Text>}
                </View>
              </View>
            ))}
          </ScrollView>
        </Section>

        {ev.schedule.length > 0 && (
          <Section title="赛程安排" className="mt-3">
            <ScrollView scrollX className="whitespace-nowrap" enhanced showScrollbar={false}>
              {ev.schedule.map((s, i) => (
                <View key={i} className="inline-flex w-[76px] flex-col items-center text-center align-top whitespace-normal">
                  <Text className="text-[14px] font-bold">{fmt(s.date, "MM.DD")}</Text>
                  <Text className="text-[10px] text-muted">{fmt(s.date, "W")}</Text>
                  <View className="my-1.5 h-2.5 w-2.5 rounded-full bg-brand-400" />
                  <Text className="px-1 text-[11px] leading-tight text-gray-600">{s.title}</Text>
                </View>
              ))}
            </ScrollView>
          </Section>
        )}

        {ev.zones.length > 0 && (
          <Section title="场地规划" className="mt-3">
            <View className="flex gap-2">
              {ev.zones.map((z) => (
                <View key={z.name} className="flex-1 overflow-hidden rounded-xl bg-gray-50">
                  <Img src={z.image} className="h-[56px] w-full" />
                  <View className="p-1.5">
                    <View className="text-[12px] font-semibold">{z.name}</View>
                    <View className="truncate text-[10px] text-muted">{z.desc}</View>
                  </View>
                </View>
              ))}
            </View>
          </Section>
        )}

        <Card className="mt-3 flex p-2">
          {tiles.map((t) => (
            <View key={t.key} className="flex flex-1 items-start gap-1 p-1.5" onClick={() => setInfo(t.key)}>
              <Icon name={t.icon} size={18} color="#fc2a74" />
              <View className="min-w-0">
                <View className="text-[12px] font-semibold">{t.title}</View>
                <View className="text-[10px] leading-tight text-muted">{t.sub}</View>
              </View>
            </View>
          ))}
        </Card>

        {ev.intro && (
          <Section title="赛事介绍" className="mt-3">
            <Text className="text-[14px] leading-relaxed text-gray-700" style={{ whiteSpace: "pre-line" }}>
              {ev.intro}
            </Text>
            <View className="mt-3 flex flex-wrap justify-between">
              {ev.gallery.map((g) => (
                <Img key={g} src={g} className="mb-2 h-[110px] w-[49%] rounded-xl" />
              ))}
            </View>
          </Section>
        )}

        {products.length > 0 && (
          <Section title="赛事周边" more="去商城" onMore={() => go("/pages/mall/index")} className="mt-3">
            <ScrollView scrollX className="whitespace-nowrap" enhanced showScrollbar={false}>
              {products.map((p) => (
                <View key={p.id} className="mr-2.5 inline-block w-[110px] align-top whitespace-normal" onClick={() => go(`/package-mall/pages/product/index?id=${p.id}`)}>
                  <Img src={p.images[0]} className="h-[110px] w-full rounded-xl" />
                  <View className="mt-1 truncate text-[12px]">{p.title}</View>
                  <Price cents={p.price} size="sm" />
                </View>
              ))}
            </ScrollView>
          </Section>
        )}

        {ev.sponsors.filter((s) => s.enabled).length > 0 && (
          <Section title="赞助商" className="mt-3">
            {ev.sponsors
              .filter((s) => s.enabled)
              .map((s) => (
                <View key={s.name} className="mb-2 flex items-center gap-2 rounded-xl bg-gray-50 p-2.5">
                  <View className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[12px] font-bold text-brand-500">{s.name.slice(0, 2)}</View>
                  <View className="min-w-0 flex-1">
                    <View className="flex items-center gap-1 text-[13px] font-semibold">
                      {s.name} <Badge tone="orange">{s.level}</Badge>
                    </View>
                    <View className="truncate text-[11px] text-muted">{s.intro}</View>
                  </View>
                </View>
              ))}
          </Section>
        )}

        {org && (
          <Card className="mt-3 flex items-center gap-3 p-3.5">
            <View className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 font-bold text-brand-500">{org.name.slice(0, 2)}</View>
            <View className="min-w-0 flex-1">
              <View className="font-semibold">{org.name}</View>
              <View className="truncate text-[12px] text-muted">{org.address}</View>
            </View>
            <Button variant="outline" size="sm" onClick={() => Taro.makePhoneCall({ phoneNumber: org.contactPhone }).catch(() => {})}>
              联系主办方
            </Button>
          </Card>
        )}
      </View>

      <BottomBar className="flex items-center gap-2">
        <View
          className="flex h-11 w-16 flex-col items-center justify-center text-[11px]"
          onClick={async () => {
            if (!requireLogin(`/package-event/pages/detail/index?id=${id}`)) return;
            const r = await api<{ favorited: boolean }>(`/events/${id}/favorite`, { body: {} });
            setFav(r.favorited);
            toast(r.favorited ? "已收藏" : "已取消收藏");
          }}
        >
          <Icon name="star" size={20} color={favorited ? "#f59e0b" : "#4b5563"} />
          {favorited ? "已收藏" : "收藏"}
        </View>
        <Button
          className="h-11 flex-1"
          size="lg"
          disabled={!purchasable}
          onClick={() => go(`/package-event/pages/tickets/index?id=${ev.id}`)}
        >
          {purchasable ? (ev.mode === "watch" ? "立即购票" : "立即报名 / 购票") : phase === "upcoming" ? `${fmt(ev.regStartAt, "MM月DD日 HH:mm")} 开售` : EVENT_PHASES[phase]}
        </Button>
      </BottomBar>

      <Sheet open={!!cur} onClose={() => setInfo(null)} title={cur?.title}>
        <View className="pb-6 text-[14px] leading-relaxed text-gray-700">{cur?.body}</View>
      </Sheet>
    </View>
  );
}
