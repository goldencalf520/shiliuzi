import { Picker, Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams } from "@/lib/hooks";
import { back } from "@/lib/nav";
import { run } from "@/lib/ui";
import { BottomBar, Button, Card, Icon, Loading, Switch, TextArea, TextField, cn } from "@/components/ui";
import { ImagePicker } from "@/components/image-picker";
import type { EventRow } from "@/lib/types";
import type { EventGroup, ScheduleItem, Sponsor } from "@shared/types";

export default function EventDetailEditor() {
  const { id } = useParams();
  const [f, setF] = useState<{ subtitle: string; notices: string[]; intro: string; gallery: string[]; disclaimer: string; forceReadSeconds: number; sponsors: Sponsor[]; groups: EventGroup[]; schedule: ScheduleItem[] } | null>(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ event: EventRow }>(`/organizer/events/${id}`).then(({ event: e }) =>
      setF({ subtitle: e.subtitle ?? "", notices: e.notices.length ? e.notices : [""], intro: e.intro ?? "", gallery: e.gallery, disclaimer: e.disclaimer ?? "", forceReadSeconds: e.forceReadSeconds, sponsors: e.sponsors, groups: e.groups, schedule: e.schedule.map((s) => ({ ...s, date: s.date.slice(0, 10) })) }),
    );
  }, [id]);
  if (!f) return <Loading />;
  const title = (n: number, t: string, extra?: React.ReactNode) => (
    <View className="mt-5 mb-2 flex items-center gap-2 font-bold">
      <View className="h-4 w-1 rounded-full bg-brand-500" />
      {n}. {t}
      <View className="ml-auto">{extra}</View>
    </View>
  );
  const addBtn = (label: string, fn: () => void) => (
    <View className="flex h-9 items-center justify-center rounded-lg border border-dashed border-gray-300 text-[13px] text-muted" onClick={fn}>
      + {label}
    </View>
  );
  return (
    <View className="px-3 pt-3">
      <Card className="p-4 pt-0">
        {title(1, "购票须知")}
        {f.notices.map((n, i) => (
          <View key={i} className="mb-2 flex items-center gap-2">
            <View className="flex-1">
              <TextField value={n} onChange={(v) => setF({ ...f, notices: f.notices.map((x, j) => (j === i ? v : x)) })} maxLength={60} />
            </View>
            <View onClick={() => setF({ ...f, notices: f.notices.filter((_, j) => j !== i) })}>
              <Icon name="trash-2" size={16} color="#9ca3af" />
            </View>
          </View>
        ))}
        {addBtn("新增一条", () => setF({ ...f, notices: [...f.notices, ""] }))}
        {title(2, "活动简介与详情")}
        <TextField value={f.subtitle} onChange={(v) => setF({ ...f, subtitle: v })} maxLength={40} placeholder="副标题（选填）" />
        <View className="mt-2">
          <TextArea value={f.intro} onChange={(v) => setF({ ...f, intro: v })} maxLength={1000} className="h-44" placeholder="介绍赛事亮点、赛程与规则…" />
        </View>
        {title(3, "参赛组别")}
        {f.groups.map((g, i) => (
          <View key={i} className="mb-2 flex items-center gap-2">
            <View className="w-16">
              <TextField value={g.code} onChange={(v) => setF({ ...f, groups: f.groups.map((x, j) => (j === i ? { ...x, code: v } : x)) })} placeholder="U10" maxLength={8} />
            </View>
            <View className="flex-1">
              <TextField value={g.name} onChange={(v) => setF({ ...f, groups: f.groups.map((x, j) => (j === i ? { ...x, name: v } : x)) })} placeholder="半场 3×3" maxLength={12} />
            </View>
            <View className="w-20">
              <TextField value={g.ages} onChange={(v) => setF({ ...f, groups: f.groups.map((x, j) => (j === i ? { ...x, ages: v } : x)) })} placeholder="9-10岁" maxLength={12} />
            </View>
            <View onClick={() => setF({ ...f, groups: f.groups.filter((_, j) => j !== i) })}>
              <Icon name="x" size={16} color="#9ca3af" />
            </View>
          </View>
        ))}
        {addBtn("新增组别", () => setF({ ...f, groups: [...f.groups, { code: "", name: "", ages: "" }] }))}
        {title(4, "赛程安排")}
        {f.schedule.map((s, i) => (
          <View key={i} className="mb-2 flex items-center gap-2">
            <Picker mode="date" value={s.date} onChange={(e) => setF({ ...f, schedule: f.schedule.map((x, j) => (j === i ? { ...x, date: e.detail.value } : x)) })}>
              <View className="flex h-10 w-28 items-center rounded-lg border border-solid border-gray-200 px-2 text-[13px]">{s.date || "选择日期"}</View>
            </Picker>
            <View className="flex-1">
              <TextField value={s.title} onChange={(v) => setF({ ...f, schedule: f.schedule.map((x, j) => (j === i ? { ...x, title: v } : x)) })} placeholder="开幕式 · 小组赛" maxLength={30} />
            </View>
            <View onClick={() => setF({ ...f, schedule: f.schedule.filter((_, j) => j !== i) })}>
              <Icon name="x" size={16} color="#9ca3af" />
            </View>
          </View>
        ))}
        {addBtn("新增赛程", () => setF({ ...f, schedule: [...f.schedule, { date: "", title: "" }] }))}
        {title(5, "详情图集", <Text className="text-[12px] font-normal text-muted">共 {f.gallery.length} 张</Text>)}
        <ImagePicker value={f.gallery} onChange={(v) => setF({ ...f, gallery: v })} max={12} />
        {title(6, "赛事通用免责说明")}
        <TextArea value={f.disclaimer} onChange={(v) => setF({ ...f, disclaimer: v })} maxLength={1000} />
        {title(7, "协议强制阅读秒数")}
        <View className="flex gap-2">
          {[0, 5, 10, 15, 30].map((s) => (
            <View key={s} className={cn("flex h-9 flex-1 items-center justify-center rounded-lg border border-solid text-[13px]", f.forceReadSeconds === s ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")} onClick={() => setF({ ...f, forceReadSeconds: s })}>
              {s === 0 ? "不强制" : `${s}秒`}
            </View>
          ))}
        </View>
        {title(8, "赞助商卡片", <Text className="text-[12px] font-normal text-brand-500" onClick={() => setF({ ...f, sponsors: [...f.sponsors, { name: "", level: "金牌", intro: "", url: "", enabled: true }] })}>+ 新增赞助商</Text>)}
        {f.sponsors.map((s, i) => {
          const upd = (p: Partial<Sponsor>) => setF({ ...f, sponsors: f.sponsors.map((x, j) => (j === i ? { ...x, ...p } : x)) });
          return (
            <View key={i} className="mb-3 rounded-xl bg-gray-50 p-3">
              <View className="flex items-center gap-2">
                <View className="flex-1">
                  <TextField value={s.name} onChange={(v) => upd({ name: v })} placeholder="名称" maxLength={20} />
                </View>
                <Picker mode="selector" range={["冠名", "金牌", "银牌", "合作"]} onChange={(e) => upd({ level: ["冠名", "金牌", "银牌", "合作"][Number(e.detail.value)] })}>
                  <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 bg-white px-3 text-[13px]">{s.level} ▾</View>
                </Picker>
                <View onClick={() => setF({ ...f, sponsors: f.sponsors.filter((_, j) => j !== i) })}>
                  <Icon name="x" size={16} color="#9ca3af" />
                </View>
              </View>
              <View className="mt-2">
                <TextField value={s.intro} onChange={(v) => upd({ intro: v })} placeholder="简介" maxLength={60} />
              </View>
              <View className="mt-2 flex items-center justify-between text-[13px]">
                <Text className="text-muted">启用</Text>
                <Switch checked={s.enabled} onChange={(v) => upd({ enabled: v })} />
              </View>
            </View>
          );
        })}
      </Card>
      <BottomBar>
        <Button
          size="lg"
          className="w-full"
          loading={busy}
          onClick={async () => {
            setBusy(true);
            const r = await run(() => api(`/organizer/events/${id}/detail`, { method: "PUT", body: { ...f, notices: f.notices.filter((n) => n.trim()), schedule: f.schedule.filter((s) => s.date && s.title) } }), { success: "图文详情已保存" });
            setBusy(false);
            if (r) back();
          }}
        >
          保存图文详情
        </Button>
      </BottomBar>
    </View>
  );
}
