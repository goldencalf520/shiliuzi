"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { MapPin } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Field, ImagePicker, Segmented, SelectInput, Stepper, TextArea, TextInput, useAction } from "./client";
import { cn } from "./ui";
import { parseCstInput } from "@/shared/format";

const SPORTS = ["篮球", "足球", "羽毛球", "跑步", "乒乓球", "网球", "游泳", "骑行"];

export function PostComposer({ initialKind, topics }: { initialKind: "post" | "buddy"; topics: string[] }) {
  const router = useRouter();
  const [kind, setKind] = useState(initialKind);
  const [content, setContent] = useState("");
  const [images, setImages] = useState<string[]>([]);
  const [picked, setPicked] = useState<string[]>([]);
  const [custom, setCustom] = useState("");
  const [location, setLocation] = useState("");
  const [sport, setSport] = useState("篮球");
  const [time, setTime] = useState("");
  const [people, setPeople] = useState(4);
  const allTopics = [...new Set([...picked, ...topics])];
  const [submit, pending] = useAction(
    () =>
      api<{ id: number }>("/posts", {
        body: {
          kind,
          content,
          images,
          topics: kind === "buddy" ? [...picked, "找队友"] : picked,
          location: location || undefined,
          buddySport: kind === "buddy" ? sport : undefined,
          buddyTime: kind === "buddy" && time ? parseCstInput(time)?.toISOString() : undefined,
          buddyPeople: kind === "buddy" ? people : undefined,
        },
      }),
    { success: "发布成功", refresh: false },
  );
  return (
    <div className="space-y-3 px-3 pt-2">
      <Segmented
        value={kind}
        onChange={setKind}
        options={[
          { value: "post", label: "📷 分享动态" },
          { value: "buddy", label: "🤝 找搭子" },
        ]}
      />
      <div className="rounded-card bg-white p-4 shadow-card">
        <TextArea
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={1000}
          className="h-36 border-0 px-0"
          placeholder={kind === "buddy" ? "说说你的约球计划：水平、场地、费用 AA 等…" : "分享你的运动瞬间、赛事感受…"}
        />
        {kind === "post" && <ImagePicker value={images} onChange={setImages} max={9} className="mt-2" />}
      </div>
      {kind === "buddy" && (
        <div className="rounded-card bg-white px-4 py-1 shadow-card">
          <Field label="运动项目">
            <SelectInput value={sport} onChange={(e) => setSport(e.target.value)}>
              {SPORTS.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </SelectInput>
          </Field>
          <Field label="约球时间">
            <TextInput type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
          <Field label="总人数">
            <Stepper value={people} onChange={setPeople} min={2} max={50} />
          </Field>
        </div>
      )}
      <div className="rounded-card bg-white p-4 shadow-card">
        <p className="mb-2 text-[14px] font-semibold">添加话题（最多 5 个）</p>
        <div className="flex flex-wrap gap-2">
          {allTopics.map((t) => {
            const on = picked.includes(t);
            return (
              <button
                key={t}
                onClick={() => setPicked(on ? picked.filter((x) => x !== t) : picked.length >= 5 ? picked : [...picked, t])}
                className={cn("rounded-full px-3 py-1 text-[13px]", on ? "bg-brand-500 text-white" : "bg-gray-100 text-gray-600")}
              >
                #{t}
              </button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <TextInput value={custom} onChange={(e) => setCustom(e.target.value.replace(/[#\s]/g, ""))} maxLength={12} placeholder="自定义话题" />
          <Button
            variant="outline"
            className="shrink-0 rounded-lg"
            disabled={!custom || picked.length >= 5}
            onClick={() => {
              setPicked([...new Set([...picked, custom])]);
              setCustom("");
            }}
          >
            添加
          </Button>
        </div>
      </div>
      <div className="flex items-center gap-2 rounded-card bg-white px-4 py-3 shadow-card">
        <MapPin size={18} className="text-brand-500" />
        <input value={location} onChange={(e) => setLocation(e.target.value)} maxLength={40} placeholder="添加地点（选填）" className="flex-1 text-[14px]" />
      </div>
      <Button
        size="lg"
        className="w-full"
        loading={pending}
        disabled={content.trim().length < 2 || (kind === "buddy" && !time)}
        onClick={async () => {
          const r = await submit();
          if (r) router.replace(`/community/${r.id}`);
        }}
      >
        发布
      </Button>
    </div>
  );
}
