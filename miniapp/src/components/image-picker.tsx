import Taro from "@tarojs/taro";
import { Image, Text, View } from "@tarojs/components";
import { useState } from "react";
import { assetUrl, uploadImage } from "@/lib/api";
import { toast } from "@/lib/ui";
import { Icon, cn } from "./ui";

/** Choose → upload → URL list (images are compressed by WeChat before upload) */
export function ImagePicker({ value, onChange, max = 1, label = "上传图片", tileClassName }: { value: string[]; onChange: (v: string[]) => void; max?: number; label?: string; tileClassName?: string }) {
  const [busy, setBusy] = useState(false);
  const pick = async () => {
    try {
      const r = await Taro.chooseMedia({ count: max - value.length, mediaType: ["image"], sizeType: ["compressed"] });
      setBusy(true);
      const urls: string[] = [];
      for (const f of r.tempFiles) urls.push(await uploadImage(f.tempFilePath));
      onChange([...value, ...urls]);
    } catch (e) {
      const msg = (e as { errMsg?: string }).errMsg ?? (e instanceof Error ? e.message : "");
      if (msg && !msg.includes("cancel")) toast(msg, "error");
    } finally {
      setBusy(false);
    }
  };
  return (
    <View className="flex flex-wrap gap-2">
      {value.map((src, i) => (
        <View key={src + i} className={cn("relative h-20 w-20 overflow-hidden rounded-xl bg-gray-100", tileClassName)}>
          {src.startsWith("emoji:") ? <View className="flex h-full w-full items-center justify-center text-[30px]">{src.slice(6)}</View> : <Image src={assetUrl(src)} mode="aspectFill" className="h-full w-full" />}
          <View className="absolute top-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/60" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            <Icon name="x" size={12} color="#fff" />
          </View>
        </View>
      ))}
      {value.length < max && (
        <View className={cn("flex h-20 w-20 flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-gray-300 bg-gray-50 text-[12px] text-muted", tileClassName)} onClick={() => !busy && pick()}>
          <Icon name="image-plus" size={20} color="#8a8a93" />
          <Text>{busy ? "上传中" : label}</Text>
        </View>
      )}
    </View>
  );
}
