import Link from "next/link";
import { notFound } from "next/navigation";
import { BadgeCheck, CalendarClock, ChevronRight, ClipboardList, FileBadge2, MapPin, ReceiptText, ScanLine, ShieldCheck, Timer, Users } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { getEventDetail } from "@/server/services/events";
import { listPosts } from "@/server/services/community";
import { NavBar } from "@/components/client";
import { FavoriteButton, InfoTiles, ShareButton } from "@/components/event-client";
import { PhaseBadge } from "@/components/event";
import { Badge, Card, Img, Price, Section, cn, btnClass } from "@/components/ui";
import { describeRefund, isPurchasable } from "@/shared/event";
import { EVENT_PHASES, REALNAME_MODES, TICKET_KINDS, type RealnameMode, type TicketKind } from "@/shared/constants";
import { dayCount, fmt, fmtRange } from "@/shared/format";

const GROUP_COLORS = [
  "from-emerald-50 to-emerald-100/60 text-emerald-600",
  "from-blue-50 to-blue-100/60 text-blue-600",
  "from-rose-50 to-rose-100/60 text-rose-500",
  "from-amber-50 to-amber-100/60 text-amber-600",
];
const KIND_ICON: Record<string, string> = { athlete: "🏃", audience: "🎫", family: "👨‍👧", vip: "👑" };

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const d = await getEventDetail(Number((await params).id));
  return { title: d?.event.title ?? "赛事详情" };
}

export default async function EventDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await getCurrentUser();
  const d = Number.isInteger(id) ? await getEventDetail(id, user?.id, { countView: true }) : null;
  if (!d || (d.event.status !== "published" && d.event.status !== "offline")) notFound();
  const { event: ev, types, org, phase, products } = d;
  const posts = await listPosts({ eventId: ev.id, limit: 4 });
  const athleteTypes = types.filter((t) => t.kind === "athlete" && t.quota > 0);
  const quota = athleteTypes.reduce((a, t) => a + t.quota, 0);
  const left = athleteTypes.reduce((a, t) => a + t.stock, 0);
  const purchasable = isPurchasable(phase) && ev.status === "published";
  const refund = types[0]?.refundRule;

  return (
    <div className="pb-24">
      <div className="relative">
        <div className="absolute inset-x-0 top-0 z-30">
          <NavBar tone="transparent" title="" home />
        </div>
        <div className="relative aspect-[823/492] overflow-hidden">
          <Img src={ev.cover} alt={ev.title} className="h-full w-full" />
          <div className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-page to-transparent" />
        </div>
      </div>

      <div className="relative -mt-8 space-y-3 px-3">
        <Card className="p-4">
          <div className="flex items-start gap-2">
            <h1 className="flex-1 text-[19px] leading-snug font-bold">{ev.title}</h1>
            <PhaseBadge phase={phase} mode={ev.mode} className="mt-1" />
          </div>
          {ev.subtitle && <p className="mt-1 text-[13px] text-muted">{ev.subtitle}</p>}
          <div className="mt-2 flex flex-wrap gap-1">
            {ev.tags.map((t) => (
              <Badge key={t} tone="brand">
                # {t}
              </Badge>
            ))}
            {ev.realnameMode !== "none" && (
              <Badge tone="blue">
                <ShieldCheck size={11} />
                {REALNAME_MODES[ev.realnameMode as RealnameMode]}实名
              </Badge>
            )}
          </div>
          <div className="mt-4 grid grid-cols-5 divide-x divide-line text-center">
            {[
              { icon: <CalendarClock size={18} />, label: "时间", value: fmtRange(ev.startAt, ev.endAt).replace(/^\d{4}\./, ""), sub: `共${dayCount(ev.startAt, ev.endAt)}天` },
              { icon: <MapPin size={18} />, label: "地点", value: ev.venue, sub: ev.district },
              { icon: <Users size={18} />, label: "主办方", value: org?.name, sub: org?.verified ? "官方认证" : "" },
              { icon: <Timer size={18} />, label: "报名截止", value: fmt(ev.regEndAt, "MM.DD HH:mm"), sub: fmt(ev.regEndAt, "W") },
              {
                icon: <BadgeCheck size={18} />,
                label: "剩余名额",
                value: quota ? `${left}/${quota}` : "充足",
                sub: quota && left / quota < 0.3 ? <span className="rounded bg-brand-50 px-1 text-brand-500">名额紧张</span> : "",
              },
            ].map((x) => (
              <div key={x.label} className="px-1">
                <div className="flex justify-center text-brand-400">{x.icon}</div>
                <div className="mt-1 text-[11px] text-muted">{x.label}</div>
                <div className="mt-0.5 line-clamp-2 text-[11px] leading-tight font-semibold">{x.value}</div>
                <div className="mt-0.5 text-[10px] text-muted">{x.sub}</div>
              </div>
            ))}
          </div>
        </Card>

        {ev.groups.length > 0 && (
          <Section title="参赛组别" more="查看组别规则" moreHref={`/events/${ev.id}/tickets`}>
            <div className="grid grid-cols-3 gap-2">
              {ev.groups.map((g, i) => (
                <div key={g.code} className={cn("rounded-xl bg-gradient-to-br p-3", GROUP_COLORS[i % GROUP_COLORS.length])}>
                  <div className="text-[22px] leading-none font-black italic">{g.code}</div>
                  <div className="mt-1.5 text-[12px] font-semibold text-ink">{g.name}</div>
                  <div className="text-[11px] opacity-80">{g.ages}</div>
                </div>
              ))}
            </div>
          </Section>
        )}

        <Section title="报名 / 购票">
          <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
            {types.map((t) => (
              <Link
                key={t.id}
                href={`/events/${ev.id}/tickets?tt=${t.id}`}
                className={cn("w-[132px] shrink-0 rounded-xl border p-2.5", t.stock <= 0 ? "border-gray-100 bg-gray-50 opacity-60" : "border-brand-100 bg-brand-50/40")}
              >
                <div className="flex items-center gap-1.5">
                  <span className="text-lg">{KIND_ICON[t.kind]}</span>
                  <div className="min-w-0">
                    <div className="truncate text-[13px] font-semibold">{t.name}</div>
                    <div className="truncate text-[10px] text-muted">{t.desc || TICKET_KINDS[t.kind as TicketKind]}</div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between">
                  <Price cents={t.price} size="sm" suffix={t.mode === "team" ? "/队" : t.kind === "family" ? "/组" : "/人"} />
                  {t.stock <= 0 ? <span className="text-[10px] text-muted">已售罄</span> : <ChevronRight size={14} className="text-gray-400" />}
                </div>
              </Link>
            ))}
          </div>
        </Section>

        {ev.schedule.length > 0 && (
          <Section title="赛程安排">
            <div className="no-scrollbar -mx-4 overflow-x-auto px-4">
              <div className="relative flex min-w-full">
                <div className="absolute top-[34px] right-6 left-6 h-0.5 bg-gradient-to-r from-emerald-300 via-brand-300 to-amber-300" />
                {ev.schedule.map((s, i) => (
                  <div key={i} className="relative flex min-w-[76px] flex-1 flex-col items-center text-center">
                    <span className="text-[14px] font-bold">{fmt(s.date, "MM.DD").replace(/^0/, "")}</span>
                    <span className="text-[10px] text-muted">{fmt(s.date, "W")}</span>
                    <span className="my-1.5 h-2.5 w-2.5 rounded-full border-2 border-white bg-brand-400 ring-2 ring-brand-200" />
                    <span className="px-1 text-[11px] leading-tight text-gray-600">{s.title.split(" · ").join("\n")}</span>
                  </div>
                ))}
              </div>
            </div>
          </Section>
        )}

        {ev.zones.length > 0 && (
          <Section title="场地规划">
            <div className="grid grid-cols-4 gap-2">
              {ev.zones.map((z) => (
                <div key={z.name} className="overflow-hidden rounded-xl bg-gray-50">
                  <Img src={z.image} alt={z.name} className="aspect-[4/3] w-full" />
                  <div className="p-1.5">
                    <div className="text-[12px] font-semibold">{z.name}</div>
                    <div className="truncate text-[10px] text-muted">{z.desc}</div>
                  </div>
                </div>
              ))}
            </div>
          </Section>
        )}

        <Card className="p-3">
          <InfoTiles
            tiles={[
              {
                key: "notice",
                title: "报名须知",
                sub: "参赛资格与材料必读",
                icon: <ClipboardList size={20} />,
                content: (
                  <ol className="list-decimal space-y-2 pl-5">
                    {ev.notices.map((n) => (
                      <li key={n}>{n}</li>
                    ))}
                    {ev.realnameMode !== "none" && <li>本赛事要求{REALNAME_MODES[ev.realnameMode as RealnameMode]}实名认证</li>}
                  </ol>
                ),
              },
              {
                key: "refund",
                title: "退款规则",
                sub: "退款政策与说明",
                icon: <ReceiptText size={20} />,
                content: (
                  <div className="space-y-4">
                    {types.map((t) => (
                      <div key={t.id}>
                        <p className="font-semibold">{t.name}</p>
                        <ul className="mt-1 list-disc space-y-1 pl-5 text-[13px] text-gray-600">
                          {describeRefund(t.refundRule).map((l) => (
                            <li key={l}>{l}</li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                ),
              },
              {
                key: "verify",
                title: "核销说明",
                sub: "入场核销流程",
                icon: <ScanLine size={20} />,
                content: (
                  <ol className="list-decimal space-y-2 pl-5">
                    <li>报名/购票成功后，在「我的 - 电子票」中查看入场二维码。</li>
                    <li>二维码每 5 分钟自动刷新，截图转发无效。</li>
                    <li>入场时向工作人员出示二维码及本人证件，扫码核销后即可入场。</li>
                    <li>每张电子票仅可核销一次。</li>
                  </ol>
                ),
              },
              {
                key: "cert",
                title: "证书说明",
                sub: "完赛证书领取及规则",
                icon: <FileBadge2 size={20} />,
                content: (
                  <ol className="list-decimal space-y-2 pl-5">
                    <li>赛事结束后，主办方将在 7 个工作日内录入成绩。</li>
                    <li>成绩发布后，可在「我的赛事 - 成绩证书」中查看、保存和分享电子证书。</li>
                    <li>证书由石榴籽官方认证颁发，可通过证书编号验证真伪。</li>
                  </ol>
                ),
              },
            ]}
          />
        </Card>

        {ev.intro && (
          <Section title="赛事介绍">
            <p className="text-[14px] leading-relaxed whitespace-pre-line text-gray-700">{ev.intro}</p>
            {ev.gallery.length > 0 && (
              <div className="mt-3 grid grid-cols-2 gap-2">
                {ev.gallery.map((g) => (
                  <Img key={g} src={g} className="aspect-[4/3] w-full rounded-xl" />
                ))}
              </div>
            )}
          </Section>
        )}

        {products.length > 0 && (
          <Section title="赛事周边" more="去商城" moreHref="/mall">
            <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4">
              {products.map((p) => (
                <Link key={p.id} href={`/mall/products/${p.id}`} className="w-[120px] shrink-0">
                  <Img src={p.images[0]} className="aspect-square w-full rounded-xl" />
                  <p className="mt-1 truncate text-[12px]">{p.title}</p>
                  <Price cents={p.price} size="sm" />
                </Link>
              ))}
            </div>
          </Section>
        )}

        {ev.sponsors.filter((s) => s.enabled).length > 0 && (
          <Section title="赞助商">
            <div className="grid grid-cols-2 gap-2">
              {ev.sponsors
                .filter((s) => s.enabled)
                .map((s) => (
                  <div key={s.name} className="flex items-center gap-2 rounded-xl bg-gray-50 p-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white text-[12px] font-bold text-brand-500 ring-1 ring-line">{s.name.slice(0, 2)}</span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[13px] font-semibold">
                        {s.name}
                        <Badge tone="orange">{s.level}</Badge>
                      </div>
                      <div className="truncate text-[11px] text-muted">{s.intro}</div>
                    </div>
                  </div>
                ))}
            </div>
          </Section>
        )}

        {posts.length > 0 && (
          <Section title="赛事动态" more="更多" moreHref="/community?tab=event">
            <div className="grid grid-cols-2 gap-2">
              {posts.map(({ post, author }) => (
                <Link key={post.id} href={`/community/${post.id}`} className="overflow-hidden rounded-xl bg-gray-50">
                  <Img src={post.images[0]} className="aspect-[4/3] w-full" />
                  <p className="line-clamp-2 p-2 text-[12px]">{post.content}</p>
                  <p className="px-2 pb-2 text-[11px] text-muted">@{author.nickname}</p>
                </Link>
              ))}
            </div>
          </Section>
        )}

        {org && (
          <Card className="flex items-center gap-3 p-3.5">
            <span className="flex h-11 w-11 items-center justify-center rounded-full bg-brand-50 font-bold text-brand-500">{org.name.slice(0, 2)}</span>
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1 font-semibold">
                {org.name}
                {org.verified && <BadgeCheck size={15} className="text-sky-brand" />}
              </p>
              <p className="truncate text-xs text-muted">{org.address}</p>
            </div>
            <a href={`tel:${org.contactPhone}`} className={btnClass("outline", "sm")}>
              联系主办方
            </a>
          </Card>
        )}
      </div>

      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 items-center gap-2 border-t border-line bg-white px-3 pt-2">
        <FavoriteButton eventId={ev.id} initial={d.favorited} loggedIn={!!user} />
        <ShareButton title={ev.title} />
        {purchasable ? (
          <Link href={`/events/${ev.id}/tickets`} className={cn(btnClass("primary", "lg"), "h-11 flex-1")}>
            {ev.mode === "watch" ? "立即购票" : "立即报名 / 购票"}
          </Link>
        ) : (
          <button disabled className={cn(btnClass("primary", "lg"), "h-11 flex-1 bg-none bg-gray-300 shadow-none")}>
            {phase === "upcoming" ? `${fmt(ev.regStartAt, "MM月DD日 HH:mm")} 开售` : EVENT_PHASES[phase]}
          </button>
        )}
      </div>
    </div>
  );
}
