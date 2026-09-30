import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go, replace } from "@/lib/nav";
import { confirm, run, toast } from "@/lib/ui";
import { Badge, BottomBar, Button, Card, ErrorView, Icon, Img, Loading, cn } from "@/components/ui";
import type { IconName } from "@/components/icon-data";
import type { EventRow, Product, TicketTypeRow } from "@/lib/types";
import type { CompletenessItem } from "@shared/event";
import { EVENT_STATUS, type EventStatus } from "@shared/constants";
import { fmt, yuanShort } from "@shared/format";
import { EventProductSheet, TagsSheet, TicketTypeSheet, ttFromRow, type EPForm, type TTForm } from "../../sheets";

interface Editor {
  event: EventRow;
  types: TicketTypeRow[];
  products: { link: { id: number; spuId: string; skuId: string; commissionRate: number; sort: number; ruleSnapshot: string | null; enabled: boolean }; product: Product | null }[];
  completeness: CompletenessItem[];
  ready: boolean;
}

export default function EventEdit() {
  const { id } = useParams();
  const { data, loading, error, reload } = usePageData(async () => {
    const [d, tags] = await Promise.all([api<Editor>(`/organizer/events/${id}`), api<{ name: string }[]>("/organizer/tags").catch(() => [])]);
    return { ...d, tagOptions: tags.map((t) => t.name) };
  });
  const [tt, setTt] = useState<TTForm | null>(null);
  const [tagsOpen, setTagsOpen] = useState(false);
  const [ep, setEp] = useState<EPForm | null>(null);
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const ev = data.event;
  const editable = ev.status !== "pending";
  const guard = (fn: () => void) => () => (editable ? fn() : toast("赛事审核中，请先撤回审核再编辑"));
  const missing = data.completeness.flatMap((c) => c.missing);
  const section = (icon: IconName, bg: string, title: string, sub: string, onClick: () => void) => (
    <View className="flex items-center gap-3 border-0 border-b border-solid border-line p-4" onClick={onClick}>
      <View className={cn("flex h-10 w-10 items-center justify-center rounded-xl", bg)}>
        <Icon name={icon} size={20} color="#fff" />
      </View>
      <View className="min-w-0 flex-1">
        <View className="font-bold">{title}</View>
        <View className="truncate text-[12px] text-muted">{sub}</View>
      </View>
      <Text className="text-[13px] text-brand-500">编辑 ›</Text>
    </View>
  );
  const post = async (path: string, success: string, ask?: string) => {
    if (ask && !(await confirm(ask))) return;
    if ((await run(() => api(path, { body: {} }), { success })) !== undefined) reload();
  };
  return (
    <View className="px-3 pt-3">
      <Card className="flex gap-3 p-3">
        <Img src={ev.cover} className="h-[100px] w-[100px] shrink-0 rounded-xl" />
        <View className="min-w-0 flex-1">
          <View className="line-clamp-2 text-[16px] font-bold">{ev.title}</View>
          <Badge tone={ev.status === "published" ? "green" : ev.status === "pending" ? "blue" : ev.status === "rejected" ? "brand" : "orange"}>{EVENT_STATUS[ev.status as EventStatus]}</Badge>
          <View className="mt-1 text-[12px] text-muted">🕘 {ev.startAt ? fmt(ev.startAt, "YYYY-MM-DD HH:mm") : "未设置"}</View>
          <View className="truncate text-[12px] text-muted">
            📍 {ev.city} {ev.venue ?? ev.address}
          </View>
          <View className="text-[12px] text-muted">
            🗓 报名 {fmt(ev.regStartAt, "MM-DD")} - {fmt(ev.regEndAt, "MM-DD")}
          </View>
        </View>
      </Card>
      {ev.status === "rejected" && ev.rejectReason && <View className="mt-3 rounded-xl bg-red-50 p-3 text-[13px] text-red-500">平台驳回原因：{ev.rejectReason}</View>}
      {ev.status === "pending" && <View className="mt-3 rounded-xl bg-blue-50 p-3 text-[13px] text-blue-600">赛事正在审核中，审核期间不可编辑。</View>}

      <Card className="mt-3 p-4">
        <View className="flex items-center gap-2">
          <Icon name="clipboard-list" size={20} color={data.ready ? "#3b82f6" : "#fc2a74"} />
          <Text className="text-[16px] font-bold">完整性检查</Text>
          {data.ready ? <Text className="text-[13px] text-emerald-500">可提交审核</Text> : <Text className="rounded-full bg-brand-50 px-2 py-0.5 text-[13px] text-brand-500">❗ 仍有缺项</Text>}
        </View>
        <View className="mt-3 flex gap-2">
          {data.completeness.map((c) => (
            <View key={c.key} className={cn("flex flex-1 flex-col items-center rounded-xl py-3", c.done ? "bg-gray-50" : "border border-solid border-brand-100 bg-brand-50")}>
              <Icon name={c.done ? "circle-check" : "circle-alert"} size={20} color={c.done ? "#10b981" : "#fc2a74"} />
              <Text className="mt-1 text-[12px] font-semibold">{c.label}</Text>
              <Text className={cn("text-[11px]", c.done ? "text-muted" : "text-brand-500")}>{c.done ? "已完成" : "未完成"}</Text>
            </View>
          ))}
        </View>
        {missing.length > 0 && (
          <View className="mt-3 text-[13px]">
            {missing.map((m) => (
              <View key={m} className="mt-1">
                • {m}
              </View>
            ))}
          </View>
        )}
      </Card>

      <Card className="mt-3">
        {section("clipboard-list", "bg-emerald-500", "基础信息", [ev.province, ev.city, ev.district, ev.venue].filter(Boolean).join(" · ") || "未填写", guard(() => go(`/package-organizer/pages/event-basic/index?id=${ev.id}`)))}
        {section("image", "bg-brand-500", "赛事图文详情", data.completeness.find((c) => c.key === "detail")?.done ? "已配置图文内容" : "未配置须知、简介、免责和图集", guard(() => go(`/package-organizer/pages/event-detail/index?id=${ev.id}`)))}
      </Card>

      <Card className="mt-3 p-4">
        <View className="flex items-center gap-3">
          <View className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500">
            <Icon name="ticket" size={20} color="#fff" />
          </View>
          <Text className="flex-1 font-bold">票种与库存</Text>
          <Text className="text-[13px] text-brand-500" onClick={guard(() => setTt(ttFromRow()))}>
            新增 ›
          </Text>
        </View>
        {data.types.length === 0 && <View className="mt-3 rounded-xl bg-gray-50 py-4 text-center text-[13px] text-muted">暂无票种，点击「新增」配置组别与价格</View>}
        {data.types.map((t) => (
          <View key={t.id} className={cn("flex items-center gap-2 border-0 border-b border-solid border-line py-2.5 text-[13px]", !t.enabled && "opacity-50")}>
            <View className="flex min-w-0 flex-1 items-center gap-2" onClick={guard(() => setTt(ttFromRow(t)))}>
              <Text className="min-w-0 flex-1 truncate font-semibold">
                {t.name}
                {!t.enabled && "（已停用）"}
              </Text>
              <Text className="text-brand-500">¥{yuanShort(t.price)}</Text>
              <Text className="text-muted">库存 {t.quota === 0 ? "∞" : t.stock}</Text>
            </View>
            <View
              className="rounded-lg bg-brand-50 p-1.5"
              onClick={guard(async () => {
                if (!(await confirm(t.sold > 0 ? `「${t.name}」已售出 ${t.sold}，将改为停用，确定吗？` : `确定删除「${t.name}」吗？`))) return;
                if (await run(() => api(`/organizer/events/${ev.id}/ticket-types/${t.id}`, { method: "DELETE" }), { success: "已处理" })) reload();
              })}
            >
              <Icon name="trash-2" size={15} color="#ff5c8f" />
            </View>
          </View>
        ))}
      </Card>

      <Card className="mt-3">{section("tag", "bg-violet-500", "赛事标签", ev.tags.length ? ev.tags.join("、") : "未选择标签", guard(() => setTagsOpen(true)))}</Card>

      <Card className="mt-3 p-4">
        <View className="flex items-center gap-3">
          <View className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-400">
            <Icon name="shopping-bag" size={20} color="#fff" />
          </View>
          <View className="flex-1">
            <View className="font-bold">带货商品</View>
            <View className="text-[12px] text-muted">选填 · 已绑定 {data.products.length}</View>
          </View>
          <Text className="text-[13px] text-brand-500" onClick={guard(() => setEp({ spuId: "", skuId: "0", commissionRate: 10, sort: 10, ruleSnapshot: "", enabled: true }))}>
            新增 ›
          </Text>
        </View>
        {data.products.map(({ link, product }) => (
          <View key={link.id} className="flex items-center gap-2 border-0 border-b border-solid border-line py-2.5 text-[12px]">
            <View className="flex min-w-0 flex-1 items-center gap-2" onClick={guard(() => setEp({ id: link.id, spuId: link.spuId, skuId: link.skuId, commissionRate: link.commissionRate, sort: link.sort, ruleSnapshot: link.ruleSnapshot ?? "", enabled: link.enabled }))}>
              <Img src={product?.images[0]} className="h-10 w-10 shrink-0 rounded-lg" />
              <Text className="min-w-0 flex-1 truncate">{product?.title ?? `SPU ${link.spuId}`}</Text>
              <Text className="text-muted">佣金 {link.commissionRate}%</Text>
            </View>
            <View className="rounded-lg bg-brand-50 p-1.5" onClick={guard(async () => (await confirm("移除该带货商品？")) && (await run(() => api(`/organizer/events/${ev.id}/products/${link.id}`, { method: "DELETE" }), { success: "已删除" })) && reload())}>
              <Icon name="trash-2" size={15} color="#ff5c8f" />
            </View>
          </View>
        ))}
      </Card>
      {(ev.status === "draft" || ev.status === "rejected") && (
        <View
          className="mt-3 text-center text-[13px] text-muted"
          onClick={async () => {
            if (!(await confirm("确定删除该赛事草稿吗？", { danger: true }))) return;
            if (await run(() => api(`/organizer/events/${ev.id}`, { method: "DELETE" }), { success: "草稿已删除" })) replace("/package-organizer/pages/events/index");
          }}
        >
          删除草稿
        </View>
      )}

      <BottomBar>
        {ev.status === "pending" ? (
          <Button variant="outline" size="lg" className="w-full" onClick={() => post(`/organizer/events/${ev.id}/withdraw`, "已撤回，可继续编辑")}>
            审核中 · 撤回审核
          </Button>
        ) : ev.status === "published" ? (
          <View className="flex gap-2">
            <Button variant="ghost" size="lg" className="flex-1" onClick={() => go(`/package-event/pages/detail/index?id=${ev.id}`)}>
              查看前台页面
            </Button>
            <Button variant="danger" size="lg" className="flex-1" onClick={() => post(`/organizer/events/${ev.id}/offline`, "已下架", "下架后用户将无法报名/购票，确定吗？")}>
              下架赛事
            </Button>
          </View>
        ) : (
          <Button size="lg" className="w-full" disabled={!data.ready} onClick={() => post(`/organizer/events/${ev.id}/submit`, "已提交上架审核")}>
            {ev.status === "offline" ? "重新提交上架审核" : "提交上架审核"}
          </Button>
        )}
      </BottomBar>

      {tt && <TicketTypeSheet eventId={ev.id} initial={tt} onClose={() => setTt(null)} onSaved={() => (setTt(null), reload())} />}
      {tagsOpen && <TagsSheet eventId={ev.id} value={ev.tags} options={data.tagOptions} onClose={() => setTagsOpen(false)} onSaved={() => (setTagsOpen(false), reload())} />}
      {ep && <EventProductSheet eventId={ev.id} initial={ep} onClose={() => setEp(null)} onSaved={() => (setEp(null), reload())} />}
    </View>
  );
}
