import { Picker, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { run, toast } from "@/lib/ui";
import { Button, Card, Empty, Field, Loading, TextArea, TextField } from "@/components/ui";
import { loadOrg } from "@/components/workbench";
import type { EventRow } from "@/lib/types";

export default function Notify() {
  const params = useParams();
  const { data: events, loading } = usePageData(async () => {
    await loadOrg("organizer");
    const rows = await api<{ event: EventRow }[]>("/organizer/events?tab=all");
    return rows.map((r) => r.event).filter((e) => e.status === "published");
  }, { reloadOnShow: false });
  const [eventId, setEventId] = useState<number | null>(params.eventId ? Number(params.eventId) : null);
  const [title, setTitle] = useState("");
  const [content, setContent] = useState("");
  if (loading && !events) return <Loading />;
  if (!events?.length) return <Empty title="暂无已上架赛事" />;
  const ev = events.find((e) => e.id === eventId) ?? events[0];
  return (
    <View className="px-3 pt-3">
      <Card className="px-4 py-2">
        <Field label="选择赛事" inline={false}>
          <Picker mode="selector" range={events.map((e) => e.title)} onChange={(e) => setEventId(events[Number(e.detail.value)].id)}>
            <View className="rounded-lg border border-solid border-gray-200 px-3 py-2.5 text-[14px]">{ev.title} ▾</View>
          </Picker>
        </Field>
        <Field label="通知标题" inline={false}>
          <TextField value={title} onChange={setTitle} maxLength={30} counter placeholder="如：检录时间提醒" />
        </Field>
        <Field label="通知内容" inline={false}>
          <TextArea value={content} onChange={setContent} maxLength={300} />
        </Field>
        <Button
          size="lg"
          className="my-3 w-full"
          disabled={!title || !content}
          onClick={async () => {
            const r = await run(() => api<{ sent: number }>("/organizer/notify", { body: { eventId: ev.id, title, content } }));
            if (r) {
              toast(`已发送给 ${r.sent} 位用户`, "success");
              setTitle("");
              setContent("");
            }
          }}
        >
          发送通知
        </Button>
      </Card>
      <View className="mt-3 px-1 text-[12px] leading-relaxed text-muted">通知以站内消息「赛事通知」发送给该赛事所有已支付的报名/购票用户。</View>
    </View>
  );
}
