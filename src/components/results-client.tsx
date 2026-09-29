"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, Segmented, SelectInput, Sheet, TextArea, TextInput, toast, useAction } from "./client";
import { AWARDS, type Award } from "@/shared/constants";

export function EventSelect({ events, param = "eventId", allLabel }: { events: { id: number; title: string }[]; param?: string; allLabel?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  return (
    <SelectInput
      value={sp.get(param) ?? ""}
      onChange={(e) => {
        const n = new URLSearchParams(sp.toString());
        if (e.target.value) n.set(param, e.target.value);
        else n.delete(param);
        router.replace(`${path}?${n}`);
      }}
    >
      <option value="">{allLabel ?? "请选择赛事"}</option>
      {events.map((e) => (
        <option key={e.id} value={e.id}>
          {e.title}
        </option>
      ))}
    </SelectInput>
  );
}

export function IssueCertButton({ eventId, holderId, name, group }: { eventId: number; holderId: number; name: string; group: string }) {
  const [open, setOpen] = useState(false);
  const [award, setAward] = useState<Award>("champion");
  const [score, setScore] = useState("");
  const [groupName, setGroupName] = useState(group);
  const [run, pending] = useAction(() => api("/organizer/results", { body: { eventId, holderId, award, score: score || undefined, groupName } }), { success: "成绩证书已发布" });
  return (
    <>
      <Button size="xs" onClick={() => setOpen(true)}>
        录入成绩
      </Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title={`录入成绩 · ${name}`}
        footer={
          <Button size="lg" className="w-full" loading={pending} onClick={async () => (await run()) !== undefined && setOpen(false)}>
            发布成绩证书
          </Button>
        }
      >
        <Field label="奖项" inline={false}>
          <Segmented size="sm" value={award} onChange={setAward} options={(Object.keys(AWARDS) as Award[]).map((k) => ({ value: k, label: AWARDS[k] }))} />
        </Field>
        <Field label="参赛组别" inline={false}>
          <TextInput value={groupName} onChange={(e) => setGroupName(e.target.value)} maxLength={20} />
        </Field>
        <Field label="成绩（选填）" inline={false}>
          <TextInput value={score} onChange={(e) => setScore(e.target.value)} maxLength={20} placeholder="如：21:18 / 28'36&quot;" />
        </Field>
        <p className="pb-2 text-xs text-muted">发布后将通过站内消息通知报名用户，并生成官方认证电子证书。</p>
      </Sheet>
    </>
  );
}

export function NotifyForm({ events }: { events: { id: number; title: string }[] }) {
  const [eventId, setEventId] = useState(events[0]?.id ?? 0);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  const [send, pending] = useAction(() => api<{ sent: number }>("/organizer/notify", { body: { eventId, title, content } }), { refresh: false });
  return (
    <div className="rounded-card bg-white px-4 py-2 shadow-card">
      <Field label="选择赛事" inline={false}>
        <SelectInput value={eventId} onChange={(e) => setEventId(Number(e.target.value))}>
          {events.map((e) => (
            <option key={e.id} value={e.id}>
              {e.title}
            </option>
          ))}
        </SelectInput>
      </Field>
      <Field label="通知标题" inline={false}>
        <TextInput value={title} onChange={(e) => setTitle(e.target.value)} maxLength={30} counter placeholder="如：检录时间提醒" />
      </Field>
      <Field label="通知内容" inline={false}>
        <TextArea value={content} onChange={(e) => setContent(e.target.value)} maxLength={300} placeholder="请输入通知内容" />
      </Field>
      <Button
        size="lg"
        className="my-3 w-full"
        loading={pending}
        disabled={!eventId || !title || !content}
        onClick={async () => {
          const r = await send();
          if (r) {
            toast(`已发送给 ${r.sent} 位报名用户`, "success");
            setTitle("");
            setContent("");
          }
        }}
      >
        发送通知
      </Button>
    </div>
  );
}
