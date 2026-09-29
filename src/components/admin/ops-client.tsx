"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { Button, ImagePicker, Switch, confirmDialog, toast, useAction } from "../client";
import { Img, cn } from "../ui";

const input = "h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-brand-400";

interface Banner {
  id?: number;
  position: "home" | "mall";
  title: string;
  image: string;
  link: string;
  sort: number;
  enabled: boolean;
}

export function BannerManager({ banners }: { banners: Banner[] }) {
  const [edit, setEdit] = useState<Banner | null>(null);
  const [save, saving] = useAction((b: Banner) => api("/admin/banners", { body: { ...b, link: b.link || undefined } }), { success: "已保存" });
  const [del] = useAction((id: number) => api(`/admin/banners/${id}`, { method: "DELETE" }), { success: "已删除" });
  return (
    <div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {banners.map((b) => (
          <div key={b.id} className={cn("overflow-hidden rounded-xl ring-1 ring-gray-100", !b.enabled && "opacity-50")}>
            <Img src={b.image} className="aspect-[5/2] w-full" />
            <div className="p-3 text-[13px]">
              <p className="truncate font-semibold">{b.title}</p>
              <p className="text-xs text-muted">
                {b.position === "home" ? "首页" : "商城"} · 排序 {b.sort} · {b.link || "无链接"}
              </p>
              <div className="mt-2 flex gap-2">
                <button onClick={() => setEdit(b)} className="text-xs text-blue-500">
                  编辑
                </button>
                <button onClick={async () => (await confirmDialog("删除该轮播图？")) && del(b.id!)} className="text-xs text-red-500">
                  删除
                </button>
              </div>
            </div>
          </div>
        ))}
        <button onClick={() => setEdit({ position: "home", title: "", image: "", link: "", sort: 10, enabled: true })} className="flex aspect-[5/3] flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-200 text-sm text-muted hover:border-brand-300">
          <Plus /> 新增轮播图
        </button>
      </div>
      {edit && (
        <div className="mt-5 grid gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-2">
          <label className="text-sm">
            标题
            <input className={input} value={edit.title} onChange={(e) => setEdit({ ...edit, title: e.target.value })} />
          </label>
          <label className="text-sm">
            位置
            <select className={input} value={edit.position} onChange={(e) => setEdit({ ...edit, position: e.target.value as "home" | "mall" })}>
              <option value="home">首页</option>
              <option value="mall">商城</option>
            </select>
          </label>
          <label className="text-sm">
            跳转链接
            <input className={input} value={edit.link} onChange={(e) => setEdit({ ...edit, link: e.target.value })} placeholder="/events/1" />
          </label>
          <label className="text-sm">
            排序
            <input className={input} type="number" value={edit.sort} onChange={(e) => setEdit({ ...edit, sort: Number(e.target.value) })} />
          </label>
          <div className="text-sm">
            图片
            <ImagePicker value={edit.image ? [edit.image] : []} onChange={(v) => setEdit({ ...edit, image: v[0] ?? "" })} tileClassName="h-24 w-56" />
          </div>
          <div className="flex items-center gap-3 text-sm">
            启用 <Switch checked={edit.enabled} onChange={(v) => setEdit({ ...edit, enabled: v })} />
          </div>
          <div className="flex gap-2 sm:col-span-2">
            <Button size="sm" loading={saving} onClick={async () => (await save(edit)) && setEdit(null)}>
              保存
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setEdit(null)}>
              取消
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function TagManager({ tags }: { tags: { id: number; name: string; sort: number; enabled: boolean }[] }) {
  const [name, setName] = useState("");
  const [save] = useAction((t: { id?: number; name: string; sort: number; enabled: boolean }) => api("/admin/tags", { body: t }), { success: "已保存" });
  const [del] = useAction((id: number) => api(`/admin/tags/${id}`, { method: "DELETE" }), { success: "已删除" });
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {tags.map((t) => (
          <span key={t.id} className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm ring-1", t.enabled ? "bg-brand-50 text-brand-600 ring-brand-200" : "bg-gray-50 text-gray-400 ring-gray-200")}>
            <button onClick={() => save({ ...t, enabled: !t.enabled })} title="点击启用/停用">
              {t.name}
            </button>
            <button onClick={async () => (await confirmDialog(`删除标签「${t.name}」？`)) && del(t.id)} className="text-gray-400 hover:text-red-500">
              <Trash2 size={13} />
            </button>
          </span>
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={10} placeholder="新标签名称" />
        <Button
          size="sm"
          disabled={!name.trim()}
          onClick={async () => {
            if (await save({ name: name.trim(), sort: tags.length + 1, enabled: true })) setName("");
          }}
        >
          添加
        </Button>
      </div>
      <p className="mt-2 text-xs text-muted">点击标签可启用/停用；赛事方在「选择赛事标签」中仅看到启用的标签。</p>
    </div>
  );
}

export function BroadcastForm() {
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [link, setLink] = useState("");
  const [send, pending] = useAction(() => api<{ sent: number }>("/admin/broadcast", { body: { title, content, link: link || undefined } }), { refresh: false });
  return (
    <div className="space-y-3">
      <input className={input} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={30} placeholder="公告标题" />
      <textarea className={cn(input, "h-28 py-2")} value={content} onChange={(e) => setContent(e.target.value)} maxLength={300} placeholder="公告内容" />
      <input className={input} value={link} onChange={(e) => setLink(e.target.value)} placeholder="跳转链接（选填）" />
      <Button
        loading={pending}
        disabled={!title || !content}
        onClick={async () => {
          const r = await send();
          if (r) {
            toast(`已发送给 ${r.sent} 位用户`, "success");
            setTitle("");
            setContent("");
            setLink("");
          }
        }}
      >
        发送给全部用户
      </Button>
    </div>
  );
}
