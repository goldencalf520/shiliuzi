"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight, CircleAlert, CircleCheck, ClipboardList, Image as ImageIcon, ShoppingBag, Tag, Ticket, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { ApiButton, Button, confirmDialog, toast, useAction } from "./client";
import { EventProductSheet, TagsSheet, TicketTypeSheet, type EventProductValues, type TicketTypeValues } from "./organizer-client";
import { Img, cn } from "./ui";
import { yuanShort } from "@/shared/format";
import type { CompletenessItem } from "@/shared/event";

interface Props {
  eventId: number;
  status: string;
  editable: boolean;
  basicSummary: string;
  detailDone: boolean;
  types: (TicketTypeValues & { id: number; stock: number; enabled: boolean; sold: number })[];
  tags: string[];
  tagOptions: string[];
  products: (EventProductValues & { id: number; title: string | null; image: string | null })[];
  completeness: CompletenessItem[];
  ready: boolean;
}

export function EventEditorSections(p: Props) {
  const [tt, setTt] = useState<{ open: boolean; value?: TicketTypeValues }>({ open: false });
  const [tagsOpen, setTagsOpen] = useState(false);
  const [prod, setProd] = useState<{ open: boolean; value?: EventProductValues }>({ open: false });
  const [delTt] = useAction((id: number) => api<{ disabled?: boolean }>(`/organizer/events/${p.eventId}/ticket-types/${id}`, { method: "DELETE" }), { success: "已处理" });
  const [delProd] = useAction((id: number) => api(`/organizer/events/${p.eventId}/products/${id}`, { method: "DELETE" }), { success: "已删除" });
  const missing = p.completeness.flatMap((c) => c.missing);
  const guard = (fn: () => void) => () => (p.editable ? fn() : toast("赛事审核中，暂不可编辑，请先撤回审核", "error"));

  return (
    <>
      <div className="rounded-card bg-white p-4 shadow-card">
        <div className="flex items-center gap-2">
          <span className={cn("flex h-9 w-9 items-center justify-center rounded-xl", p.ready ? "bg-blue-50 text-blue-500" : "bg-brand-50 text-brand-500")}>
            <ClipboardList size={20} />
          </span>
          <span className="text-[16px] font-bold">完整性检查</span>
          {p.ready ? <span className="text-sm text-emerald-500">可提交审核</span> : <span className="rounded-full bg-brand-50 px-2 py-0.5 text-sm text-brand-500">❗ 仍有缺项</span>}
        </div>
        <p className="mt-1.5 text-xs text-muted">{p.ready ? "已完成全部检查项，请提交上架审核" : "请完成以下未填写内容，确保信息完整准确"}</p>
        <div className="mt-3 grid grid-cols-4 gap-2">
          {p.completeness.map((c) => (
            <div key={c.key} className={cn("flex flex-col items-center rounded-xl py-3 text-center", c.done ? "bg-gray-50" : "bg-brand-50 ring-1 ring-brand-100")}>
              {c.done ? <CircleCheck size={20} className="text-emerald-500" /> : <CircleAlert size={20} className="text-brand-500" />}
              <span className="mt-1 text-[12px] font-semibold">{c.label}</span>
              <span className={cn("text-[11px]", c.done ? "text-muted" : "text-brand-500")}>{c.done ? "已完成" : "未完成"}</span>
            </div>
          ))}
        </div>
        {missing.length > 0 && (
          <div className="mt-3 text-[13px]">
            <p className="text-muted">缺失内容</p>
            {missing.map((m) => (
              <p key={m} className="mt-1 flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-brand-500" /> {m}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="divide-y divide-line rounded-card bg-white shadow-card">
        <Link href={p.editable ? `/organizer/events/${p.eventId}/basic` : "#"} className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500 text-white">
            <ClipboardList size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">基础信息</span>
            <span className="block truncate text-xs text-muted">{p.basicSummary}</span>
          </span>
          <span className="text-sm text-brand-500">编辑</span>
          <ChevronRight size={16} className="text-gray-300" />
        </Link>
        <Link href={p.editable ? `/organizer/events/${p.eventId}/detail` : "#"} className="flex items-center gap-3 p-4">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white">
            <ImageIcon size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">赛事图文详情</span>
            <span className="block truncate text-xs text-muted">{p.detailDone ? "已配置图文内容" : "未配置须知、简介、免责和图集"}</span>
          </span>
          <span className="text-sm text-brand-500">编辑</span>
          <ChevronRight size={16} className="text-gray-300" />
        </Link>
      </div>

      <div className="rounded-card bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-500 text-white">
            <Ticket size={20} />
          </span>
          <span className="flex-1 font-bold">票种与库存</span>
          <button onClick={guard(() => setTt({ open: true }))} className="text-sm text-brand-500">
            新增 ›
          </button>
        </div>
        {p.types.length === 0 && <p className="mt-3 rounded-xl bg-gray-50 py-4 text-center text-sm text-muted">暂无票种，点击「新增」配置组别与价格</p>}
        <div className="mt-2 divide-y divide-line">
          {p.types.map((t) => (
            <div key={t.id} className={cn("flex items-center gap-2 py-2.5 text-[13px]", !t.enabled && "opacity-50")}>
              <button onClick={guard(() => setTt({ open: true, value: t }))} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <span className="min-w-0 flex-1 truncate font-semibold">
                  {t.name}
                  {!t.enabled && "（已停用）"}
                </span>
                <span className="w-12 text-brand-500">¥{yuanShort(t.price)}</span>
                <span className="w-16 text-muted">库存 {t.quota === 0 ? "∞" : t.stock}</span>
                <span className="w-14 text-muted">名额 {t.quota || "不限"}</span>
              </button>
              <button
                aria-label="删除票种"
                onClick={guard(async () => {
                  if (await confirmDialog(t.sold > 0 ? `「${t.name}」已有 ${t.sold} 个售出，将改为停用，确定吗？` : `确定删除「${t.name}」吗？`)) delTt(t.id);
                })}
                className="rounded-lg bg-brand-50 p-1.5 text-brand-400"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <button onClick={guard(() => setTagsOpen(true))} className="flex w-full items-center gap-3 rounded-card bg-white p-4 text-left shadow-card">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-500 text-white">
          <Tag size={20} />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-bold">赛事标签</span>
          <span className="block truncate text-xs text-muted">{p.tags.length ? p.tags.join("、") : "未选择标签"}</span>
        </span>
        <span className="text-sm text-brand-500">编辑</span>
        <ChevronRight size={16} className="text-gray-300" />
      </button>

      <div className="rounded-card bg-white p-4 shadow-card">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-400 text-white">
            <ShoppingBag size={20} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block font-bold">带货商品</span>
            <span className="block text-xs text-muted">选填，可稍后配置 · 已绑定 {p.products.length}</span>
          </span>
          <button onClick={guard(() => setProd({ open: true }))} className="text-sm text-brand-500">
            新增 ›
          </button>
        </div>
        <div className="mt-2 divide-y divide-line">
          {p.products.map((x) => (
            <div key={x.id} className="flex items-center gap-2 py-2.5 text-[12px]">
              <button onClick={guard(() => setProd({ open: true, value: x }))} className="flex min-w-0 flex-1 items-center gap-2 text-left">
                <Img src={x.image} className="h-10 w-10 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate">{x.title ?? `SPU ${x.spuId}`}</span>
                  <span className="block text-muted">SKU {x.skuId}</span>
                </span>
                <span className="text-muted">佣金 {x.commissionRate}%</span>
                <span className="w-14 text-muted">排序 {x.sort}</span>
              </button>
              <button aria-label="删除" onClick={guard(async () => (await confirmDialog("确定移除该带货商品吗？")) && delProd(x.id))} className="rounded-lg bg-brand-50 p-1.5 text-brand-400">
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>
      </div>

      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5 shadow-[0_-4px_16px_rgba(0,0,0,0.04)]">
        {p.status === "pending" ? (
          <ApiButton path={`/organizer/events/${p.eventId}/withdraw`} variant="outline" size="lg" className="w-full" success="已撤回，可继续编辑">
            审核中 · 撤回审核
          </ApiButton>
        ) : p.status === "published" ? (
          <div className="flex gap-2">
            <Link href={`/events/${p.eventId}`} className="flex h-12 flex-1 items-center justify-center rounded-full border border-gray-200">
              查看前台页面
            </Link>
            <ApiButton path={`/organizer/events/${p.eventId}/offline`} variant="danger" size="lg" className="flex-1" confirmText="下架后用户将无法报名/购票，确定吗？" success="已下架">
              下架赛事
            </ApiButton>
          </div>
        ) : (
          <ApiButton path={`/organizer/events/${p.eventId}/submit`} size="lg" className="w-full" disabled={!p.ready} success="已提交上架审核，平台将在 1 个工作日内完成审核">
            {p.status === "offline" ? "重新提交上架审核" : "提交上架审核"}
          </ApiButton>
        )}
      </div>

      {tt.open && <TicketTypeSheet eventId={p.eventId} value={tt.value} open={tt.open} onClose={() => setTt({ open: false })} />}
      {tagsOpen && <TagsSheet eventId={p.eventId} value={p.tags} options={p.tagOptions} open={tagsOpen} onClose={() => setTagsOpen(false)} />}
      {prod.open && <EventProductSheet eventId={p.eventId} value={prod.value} open={prod.open} onClose={() => setProd({ open: false })} />}
    </>
  );
}

export function DeleteDraftButton({ eventId }: { eventId: number }) {
  const [run, pending] = useAction(() => api(`/organizer/events/${eventId}`, { method: "DELETE" }), { success: "草稿已删除", refresh: false });
  return (
    <Button
      variant="ghost"
      size="xs"
      loading={pending}
      onClick={async () => {
        if (await confirmDialog("确定删除该赛事草稿吗？", { danger: true })) {
          if ((await run()) !== undefined) window.location.href = "/organizer/events";
        }
      }}
    >
      删除草稿
    </Button>
  );
}
