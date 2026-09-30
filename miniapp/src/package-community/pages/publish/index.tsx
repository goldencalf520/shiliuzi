import { Picker, Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { replace } from "@/lib/nav";
import { run } from "@/lib/ui";
import { Button, Card, Field, Segmented, Stepper, TextArea, TextField, cn } from "@/components/ui";
import { ImagePicker } from "@/components/image-picker";
import { parseCstInput } from "@shared/format";

const SPORTS = ["篮球", "足球", "羽毛球", "跑步", "乒乓球", "网球", "游泳", "骑行"];

export default function Publish() {
  const params = useParams();
  const [kind, setKind] = useState<"post" | "buddy">(params.kind === "buddy" ? "buddy" : "post");
  const [content, setContent] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [location, setLocation] = useState("");
  const [sport, setSport] = useState("篮球");
  const [date, setDate] = useState("");
  const [time, setTime] = useState("19:00");
  const [people, setPeople] = useState(4);
  const [busy, setBusy] = useState(false);
  const { data: topics } = usePageData(() => api<{ name: string }[]>("/topics?limit=8"), { reloadOnShow: false });
  const all = [...new Set([...picked, ...(topics ?? []).map((t) => t.name)])];
  return (
    <View className="px-3 pt-3 pb-10">
      <Segmented
        value={kind}
        onChange={setKind}
        options={[
          { value: "post", label: "📷 分享动态" },
          { value: "buddy", label: "🤝 找搭子" },
        ]}
      />
      <Card className="mt-3 p-4">
        <TextArea value={content} onChange={setContent} maxLength={1000} className="h-36 border-0 p-0" placeholder={kind === "buddy" ? "说说你的约球计划：水平、场地、费用 AA 等…" : "分享你的运动瞬间、赛事感受…"} />
        {kind === "post" && (
          <View className="mt-2">
            <ImagePicker value={images} onChange={setImages} max={9} />
          </View>
        )}
      </Card>
      {kind === "buddy" && (
        <Card className="mt-3 px-4 py-1">
          <Field label="运动项目">
            <Picker mode="selector" range={SPORTS} onChange={(e) => setSport(SPORTS[Number(e.detail.value)])}>
              <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{sport} ▾</View>
            </Picker>
          </Field>
          <Field label="约球时间">
            <View className="flex gap-2">
              <Picker mode="date" value={date} onChange={(e) => setDate(e.detail.value)} className="flex-1">
                <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{date || "选择日期"}</View>
              </Picker>
              <Picker mode="time" value={time} onChange={(e) => setTime(e.detail.value)}>
                <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{time}</View>
              </Picker>
            </View>
          </Field>
          <Field label="总人数">
            <Stepper value={people} onChange={setPeople} min={2} max={50} />
          </Field>
        </Card>
      )}
      <Card className="mt-3 p-4">
        <View className="mb-2 text-[14px] font-semibold">添加话题（最多 5 个）</View>
        <View className="flex flex-wrap gap-2">
          {all.map((t) => {
            const on = picked.includes(t);
            return (
              <Text key={t} className={cn("rounded-full px-3 py-1 text-[13px]", on ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600")} onClick={() => setPicked(on ? picked.filter((x) => x !== t) : picked.length >= 5 ? picked : [...picked, t])}>
                #{t}
              </Text>
            );
          })}
        </View>
        <View className="mt-3 flex gap-2">
          <View className="flex-1">
            <TextField value={custom} onChange={(v) => setCustom(v.replace(/[#\s]/g, ""))} maxLength={12} placeholder="自定义话题" />
          </View>
          <Button variant="outline" disabled={!custom || picked.length >= 5} onClick={() => (setPicked([...new Set([...picked, custom])]), setCustom(""))}>
            添加
          </Button>
        </View>
      </Card>
      <Card className="mt-3 px-4 py-2">
        <TextField value={location} onChange={setLocation} maxLength={40} placeholder="📍 添加地点（选填）" className="border-0 px-0" />
      </Card>
      <Button
        size="lg"
        className="mt-4 w-full"
        loading={busy}
        disabled={content.trim().length < 2 || (kind === "buddy" && !date)}
        onClick={async () => {
          setBusy(true);
          const r = await run(
            () =>
              api<{ id: number }>("/posts", {
                body: {
                  kind,
                  content,
                  images,
                  topics: kind === "buddy" ? [...picked, "找队友"] : picked,
                  location: location || undefined,
                  buddySport: kind === "buddy" ? sport : undefined,
                  buddyTime: kind === "buddy" ? parseCstInput(`${date}T${time}`)?.toISOString() : undefined,
                  buddyPeople: kind === "buddy" ? people : undefined,
                },
              }),
            { success: "发布成功" },
          );
          setBusy(false);
          if (r) replace(`/package-community/pages/detail/index?id=${r.id}`);
        }}
      >
        发布
      </Button>
    </View>
  );
}
