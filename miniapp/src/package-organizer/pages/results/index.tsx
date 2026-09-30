import { Picker, Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { run } from "@/lib/ui";
import { Badge, Button, Card, Empty, Field, Loading, Segmented, Sheet, TextField } from "@/components/ui";
import { loadOrg } from "@/components/workbench";
import type { EventRow, Holder, Order, TicketTypeRow } from "@/lib/types";
import { AWARDS, type Award } from "@shared/constants";
import { maskName } from "@shared/format";

interface Cands {
  candidates: { holder: Holder; order: Order; tt: TicketTypeRow }[];
  certificates: { userId: number; participantName: string; award: string }[];
}

export default function Results() {
  const [eventId, setEventId] = useState<number | null>(null);
  const { data: events } = usePageData(async () => {
    await loadOrg("organizer");
    const rows = await api<{ event: EventRow }[]>("/organizer/events?tab=all");
    return rows.map((r) => r.event).filter((e) => e.status === "published");
  }, { reloadOnShow: false });
  const evId = eventId ?? events?.find((e) => e.endAt && new Date(e.endAt).getTime() < Date.now())?.id ?? events?.[0]?.id ?? null;
  const { data, loading, reload } = usePageData(() => (evId ? api<Cands>(`/organizer/results?eventId=${evId}`) : Promise.resolve(null)));
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [evId]);
  const [issue, setIssue] = useState<{ holderId: number; name: string; group: string } | null>(null);
  const [award, setAward] = useState<Award>("champion");
  const [score, setScore] = useState("");
  if (!events) return <Loading />;
  return (
    <View className="px-3 pt-3">
      <Picker mode="selector" range={events.map((e) => e.title)} onChange={(e) => setEventId(events[Number(e.detail.value)].id)}>
        <View className="rounded-lg border border-solid border-gray-200 bg-white px-3 py-2.5 text-[14px]">{events.find((e) => e.id === evId)?.title ?? "请选择赛事"} ▾</View>
      </Picker>
      {loading && !data ? (
        <Loading />
      ) : !data?.candidates.length ? (
        <Empty title="暂无可录入成绩的参赛人" desc="仅已支付的运动员/亲子报名可录入成绩" />
      ) : (
        <Card className="mt-3 p-4">
          <View className="mb-2 font-bold">参赛人（{data.candidates.length}）</View>
          {data.candidates.map(({ holder, order, tt }) => {
            const cert = data.certificates.find((c) => c.userId === order.userId && c.participantName === holder.name);
            return (
              <View key={holder.id} className="flex items-center gap-2 border-0 border-b border-solid border-line py-2.5 text-[14px]">
                <View className="min-w-0 flex-1">
                  <View className="font-semibold">
                    {maskName(holder.name)} {order.teamName && <Text className="text-[12px] font-normal text-muted">· {order.teamName}</Text>}
                  </View>
                  <View className="text-[12px] text-muted">{tt.name}</View>
                </View>
                {cert ? (
                  <Badge tone="green">{AWARDS[cert.award as Award]} · 已发布</Badge>
                ) : (
                  <Button size="xs" onClick={() => setIssue({ holderId: holder.id, name: maskName(holder.name), group: tt.name })}>
                    录入成绩
                  </Button>
                )}
              </View>
            );
          })}
        </Card>
      )}
      <Sheet
        open={!!issue}
        onClose={() => setIssue(null)}
        title={`录入成绩 · ${issue?.name ?? ""}`}
        footer={
          <Button
            size="lg"
            className="w-full"
            onClick={async () => {
              if (!issue || !evId) return;
              const r = await run(() => api("/organizer/results", { body: { eventId: evId, holderId: issue.holderId, award, score: score || undefined, groupName: issue.group } }), { success: "成绩证书已发布" });
              if (r) {
                setIssue(null);
                setScore("");
                reload();
              }
            }}
          >
            发布成绩证书
          </Button>
        }
      >
        <Field label="奖项" inline={false}>
          <Segmented size="sm" value={award} onChange={setAward} options={(Object.keys(AWARDS) as Award[]).map((k) => ({ value: k, label: AWARDS[k] }))} />
        </Field>
        <Field label="成绩（选填）" inline={false}>
          <TextField value={score} onChange={setScore} maxLength={20} placeholder="如：21:18" />
        </Field>
      </Sheet>
    </View>
  );
}
