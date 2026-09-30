import Taro from "@tarojs/taro";
import { Picker, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api, uploadImage } from "@/lib/api";
import { refreshMe, useMe } from "@/lib/session";
import { run, toast } from "@/lib/ui";
import { Avatar, Button, Card, Field, Loading, TextField } from "@/components/ui";
import { CITIES } from "@shared/constants";

export default function Profile() {
  const { me } = useMe();
  const [f, setF] = useState({ nickname: "", city: "广州市", bio: "", avatar: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (me) setF({ nickname: me.nickname, city: me.city ?? "广州市", bio: me.bio ?? "", avatar: me.avatar ?? "" });
  }, [me]);
  if (!me) return <Loading />;
  const chooseAvatar = async () => {
    try {
      const r = await Taro.chooseMedia({ count: 1, mediaType: ["image"], sizeType: ["compressed"] });
      Taro.showLoading({ title: "上传中" });
      const url = await uploadImage(r.tempFiles[0].tempFilePath);
      Taro.hideLoading();
      setF((x) => ({ ...x, avatar: url }));
    } catch (e) {
      Taro.hideLoading();
      if (e instanceof Error) toast(e.message, "error");
    }
  };
  return (
    <View className="px-3 pt-3">
      <Card className="px-4 py-2">
        <Field label="头像">
          <View onClick={chooseAvatar}>
            <Avatar src={f.avatar || null} size={64} />
          </View>
        </Field>
        <Field label="昵称">
          <TextField value={f.nickname} maxLength={20} counter onChange={(v) => setF({ ...f, nickname: v })} />
        </Field>
        <Field label="所在城市">
          <Picker mode="selector" range={CITIES} value={Math.max(0, CITIES.indexOf(f.city))} onChange={(e) => setF({ ...f, city: CITIES[Number(e.detail.value)] })}>
            <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{f.city} ▾</View>
          </Picker>
        </Field>
        <Field label="个性签名">
          <TextField value={f.bio} maxLength={60} onChange={(v) => setF({ ...f, bio: v })} placeholder="介绍一下自己吧" />
        </Field>
      </Card>
      <Button
        size="lg"
        className="mt-4 w-full"
        loading={busy}
        onClick={async () => {
          setBusy(true);
          const r = await run(() => api("/me/profile", { method: "PATCH", body: f }), { success: "已保存" });
          setBusy(false);
          if (r) refreshMe();
        }}
      >
        保存
      </Button>
    </View>
  );
}
