import Taro from "@tarojs/taro";
import { Picker, Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams } from "@/lib/hooks";
import { replace } from "@/lib/nav";
import { run, toast } from "@/lib/ui";
import { BottomBar, Button, Card, Field, Loading, Mascot, Segmented, TextField, cn } from "@/components/ui";
import { ImagePicker } from "@/components/image-picker";
import type { EventRow } from "@/lib/types";
import { PROVINCES, SPORTS } from "@shared/constants";
import { validateTimes } from "@shared/event";
import { fmt, parseCstInput } from "@shared/format";

type TimeKey = "startAt" | "endAt" | "regStartAt" | "regEndAt";
const TIME_LABELS: [TimeKey, string][] = [
  ["startAt", "赛事开始时间"],
  ["endAt", "赛事结束时间"],
  ["regStartAt", "报名开始时间"],
  ["regEndAt", "报名结束时间"],
];
const PROVINCE_LIST = Object.keys(PROVINCES);

/** 新增赛事（no id）/ 编辑基础信息（id） */
export default function EventBasic() {
  const { id } = useParams();
  const [ready, setReady] = useState(!id);
  const [f, setF] = useState({ title: "", cover: null as string | null, sport: "basketball", mode: "compete", realnameMode: "idcard", province: "", city: "", district: "", venue: "", address: "", lat: "", lng: "" });
  const [t, setT] = useState<Record<TimeKey, { d: string; h: string }>>({ startAt: { d: "", h: "09:00" }, endAt: { d: "", h: "18:00" }, regStartAt: { d: "", h: "10:00" }, regEndAt: { d: "", h: "23:59" } });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!id) return;
    api<{ event: EventRow }>(`/organizer/events/${id}`).then(({ event: e }) => {
      setF({ title: e.title, cover: e.cover, sport: e.sport, mode: e.mode, realnameMode: e.realnameMode, province: e.province ?? "", city: e.city ?? "", district: e.district ?? "", venue: e.venue ?? "", address: e.address ?? "", lat: e.lat ?? "", lng: e.lng ?? "" });
      const split = (v: string | null) => ({ d: v ? fmt(v, "YYYY-MM-DD") : "", h: v ? fmt(v, "HH:mm") : "09:00" });
      setT({ startAt: split(e.startAt), endAt: split(e.endAt), regStartAt: split(e.regStartAt), regEndAt: split(e.regEndAt) });
      setReady(true);
    });
  }, [id]);
  if (!ready) return <Loading />;
  const iso = (k: TimeKey) => (t[k].d ? (parseCstInput(`${t[k].d}T${t[k].h}`)?.toISOString() ?? null) : null);
  const times = { startAt: iso("startAt"), endAt: iso("endAt"), regStartAt: iso("regStartAt"), regEndAt: iso("regEndAt") };
  const timeErr = validateTimes(times);
  const complete = f.title.trim().length >= 2 && f.cover && f.province && f.city && Object.values(times).every(Boolean) && !timeErr;
  const cities = PROVINCES[f.province] ?? [];
  const sports = Object.entries(SPORTS);
  return (
    <View className="px-3 pt-3">
      <View className="relative overflow-hidden rounded-card border border-solid border-brand-100 bg-gradient-to-r from-brand-50 to-white p-4">
        <View className="text-[17px] font-bold text-brand-500">📋 创建赛事主表</View>
        <View className="mt-1 w-[70%] text-[12px] text-muted">保存后进入编辑总览，继续补充详情、票种库存和标签。</View>
        <Mascot size={64} className="absolute -right-1 -bottom-2" />
      </View>
      <Card className="mt-3 px-4 py-2">
        <Field label="赛事名称" required>
          <TextField value={f.title} onChange={(v) => setF({ ...f, title: v })} maxLength={50} counter placeholder="请输入赛事名称" />
        </Field>
        <Field label="赛事封面" required hint="建议 750×422，JPG/PNG">
          <ImagePicker value={f.cover ? [f.cover] : []} onChange={(v) => setF({ ...f, cover: v[0] ?? null })} tileClassName="h-24 w-40" label="上传封面" />
        </Field>
        <Field label="运动项目" required>
          <Picker mode="selector" range={sports.map(([, l]) => l)} value={Math.max(0, sports.findIndex(([k]) => k === f.sport))} onChange={(e) => setF({ ...f, sport: sports[Number(e.detail.value)][0] })}>
            <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{SPORTS[f.sport as keyof typeof SPORTS]} ▾</View>
          </Picker>
        </Field>
        <Field label="赛事类型" required>
          <Segmented
            value={f.mode}
            onChange={(v) => setF({ ...f, mode: v })}
            options={[
              { value: "watch", label: "观赛" },
              { value: "compete", label: "参赛" },
              { value: "mixed", label: "综合" },
            ]}
          />
        </Field>
        <Field label="实名认证" required>
          <Segmented
            size="sm"
            value={f.realnameMode}
            onChange={(v) => setF({ ...f, realnameMode: v })}
            options={[
              { value: "none", label: "不需要" },
              { value: "phone", label: "手机号" },
              { value: "idcard", label: "身份证" },
              { value: "face", label: "人脸" },
            ]}
          />
        </Field>
        <Field label="地区选择" required>
          <View className="flex gap-2">
            <Picker mode="selector" range={PROVINCE_LIST} onChange={(e) => {
              const p = PROVINCE_LIST[Number(e.detail.value)];
              setF({ ...f, province: p, city: PROVINCES[p][0] });
            }} className="flex-1">
              <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{f.province || "选择省份"} ▾</View>
            </Picker>
            <Picker mode="selector" range={cities} disabled={!f.province} onChange={(e) => setF({ ...f, city: cities[Number(e.detail.value)] })} className="flex-1">
              <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{f.city || "选择城市"} ▾</View>
            </Picker>
          </View>
        </Field>
        <Field label="区县/场馆">
          <View className="flex gap-2">
            <View className="flex-1">
              <TextField value={f.district} onChange={(v) => setF({ ...f, district: v })} placeholder="如：黄埔区" />
            </View>
            <View className="flex-1">
              <TextField value={f.venue} onChange={(v) => setF({ ...f, venue: v })} placeholder="场馆名称" />
            </View>
          </View>
        </Field>
        <Field label="详细地址">
          <TextField value={f.address} onChange={(v) => setF({ ...f, address: v })} placeholder="请输入详细地址" />
        </Field>
        <Field label="经纬度定位">
          <View className="flex items-center gap-2 rounded-lg bg-gray-50 px-3 py-2 text-[13px]">
            <Text className={f.lat ? "text-emerald-600" : "text-muted"}>{f.lat ? `● 已定位 ${f.lng}, ${f.lat}` : "📍 未定位"}</Text>
            <Text
              className="ml-auto rounded border border-solid border-brand-300 px-2 py-0.5 text-[12px] text-brand-500"
              onClick={() =>
                Taro.chooseLocation({})
                  .then((r) => setF({ ...f, lat: r.latitude.toFixed(4), lng: r.longitude.toFixed(4), address: f.address || r.address, venue: f.venue || r.name }))
                  .catch(() => toast("已取消选择位置"))
              }
            >
              {f.lat ? "重新定位" : "地图选点"}
            </Text>
          </View>
        </Field>
      </Card>
      <Card className="mt-3 px-4 py-2">
        <View className="pt-2 font-bold">时间设置</View>
        {TIME_LABELS.map(([k, l]) => (
          <Field key={k} label={l} required>
            <View className="flex gap-2">
              <Picker mode="date" value={t[k].d} onChange={(e) => setT({ ...t, [k]: { ...t[k], d: e.detail.value } })} className="flex-1">
                <View className={cn("flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]", !t[k].d && "text-gray-400")}>{t[k].d || "选择日期"}</View>
              </Picker>
              <Picker mode="time" value={t[k].h} onChange={(e) => setT({ ...t, [k]: { ...t[k], h: e.detail.value } })}>
                <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{t[k].h}</View>
              </Picker>
            </View>
          </Field>
        ))}
        {timeErr && <View className="mb-2 text-[12px] text-red-500">{timeErr}</View>}
        <View className="mb-2 rounded-lg bg-blue-50 p-2.5 text-[12px] leading-relaxed text-blue-700">ⓘ 赛事结束需晚于开始；报名结束需晚于报名开始且不晚于赛事开始。</View>
      </Card>
      <BottomBar>
        <Button
          size="lg"
          className="w-full"
          loading={busy}
          disabled={!complete}
          onClick={async () => {
            setBusy(true);
            const body = { ...f, ...times };
            const r = await run(() => (id ? api<{ id: number }>(`/organizer/events/${id}`, { method: "PUT", body }) : api<{ id: number }>("/organizer/events", { body })), { success: id ? "基础信息已保存" : "赛事已创建" });
            setBusy(false);
            if (r) replace(`/package-organizer/pages/event-edit/index?id=${r.id}`);
          }}
        >
          {id ? "保存基础信息" : "创建并继续完善"}
        </Button>
      </BottomBar>
    </View>
  );
}
