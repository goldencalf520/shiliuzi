"use client";

import { useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, ImagePicker, SelectInput, TextInput, useAction } from "./client";
import { CITIES } from "@/shared/constants";

export function ProfileForm({ initial }: { initial: { nickname: string; city: string; bio: string; avatar: string } }) {
  const [f, setF] = useState(initial);
  const [save, pending] = useAction(() => api("/me/profile", { method: "PATCH", body: f }), { success: "已保存" });
  return (
    <div className="rounded-card bg-white p-4 shadow-card">
      <Field label="头像">
        <ImagePicker value={f.avatar ? [f.avatar] : []} onChange={(v) => setF({ ...f, avatar: v[0] ?? "" })} tileClassName="rounded-full" label="上传" />
      </Field>
      <Field label="昵称">
        <TextInput value={f.nickname} maxLength={20} counter onChange={(e) => setF({ ...f, nickname: e.target.value })} />
      </Field>
      <Field label="所在城市">
        <SelectInput value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })}>
          {CITIES.map((c) => (
            <option key={c}>{c}</option>
          ))}
        </SelectInput>
      </Field>
      <Field label="个性签名">
        <TextInput value={f.bio} maxLength={60} onChange={(e) => setF({ ...f, bio: e.target.value })} placeholder="介绍一下自己吧" />
      </Field>
      <Button size="lg" className="mt-3 w-full" loading={pending} onClick={() => save()}>
        保存
      </Button>
    </div>
  );
}
