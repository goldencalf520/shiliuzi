import { Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { replace } from "@/lib/nav";
import { BottomBar, Button, Checkbox, ErrorView, Img, Loading } from "@/components/ui";
import type { EventDetail } from "@/lib/types";
import { DEFAULT_AGREEMENT } from "@shared/defaults";

const NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

export default function AgreementPage() {
  const { id, tt, view } = useParams();
  const { data: d, loading, error, reload } = usePageData(() => api<EventDetail>(`/events/${id}`), { reloadOnShow: false });
  const [left, setLeft] = useState<number | null>(null);
  const [checked, setChecked] = useState(false);
  useEffect(() => {
    if (d && left === null) setLeft(d.event.forceReadSeconds);
  }, [d, left]);
  useEffect(() => {
    if (!left || left <= 0) return;
    const t = setTimeout(() => setLeft((v) => (v ?? 1) - 1), 1000);
    return () => clearTimeout(t);
  }, [left]);
  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const ag = d.event.agreement ?? DEFAULT_AGREEMENT;
  return (
    <View className="px-3 pt-2">
      <View className="relative h-[120px] overflow-hidden rounded-card">
        <Img src={d.event.cover} className="h-full w-full" />
        <View className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-brand-700 to-transparent p-4 text-white">
          <Text className="text-[13px]">{d.event.title}</Text>
          <Text className="text-[26px] font-black italic">参赛协议</Text>
          {ag.updatedAt && <Text className="text-[11px]">更新时间：{ag.updatedAt}</Text>}
        </View>
      </View>
      <View className="mt-3 rounded-xl bg-brand-50 px-3 py-2.5 text-[13px] text-brand-600">⚠️ 为保障赛事安全与公平，请您在报名前完整阅读并同意本协议。</View>
      {ag.sections.map((s, i) => (
        <View key={s.title} className="mt-3 rounded-card bg-white p-4 shadow-card">
          <View className="flex items-center gap-2 text-[15px] font-bold">
            <Text className="rounded bg-brand-500 px-1.5 text-[11px] text-white">{NUM[i] ?? i + 1}</Text>
            {s.title}
          </View>
          {s.items.map((it, j) => (
            <View key={it} className="mt-1.5 text-[13px] leading-relaxed text-gray-600">
              {j + 1}. {it}
            </View>
          ))}
        </View>
      ))}
      {view !== "1" && (
        <BottomBar>
          <Checkbox checked={checked} onChange={setChecked} className="mb-2">
            我已阅读并同意<Text className="text-brand-500">《{ag.title}》</Text>
          </Checkbox>
          <Button size="lg" className="w-full" disabled={(left ?? 0) > 0 || !checked} onClick={() => replace(`/package-event/pages/participants/index?id=${id}&tt=${tt}&agreed=1`)}>
            {(left ?? 0) > 0 ? `请阅读协议（${left}s）` : "同意并继续报名"}
          </Button>
        </BottomBar>
      )}
    </View>
  );
}
