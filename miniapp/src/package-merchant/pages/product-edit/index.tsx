import { Picker, Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useParams } from "@/lib/hooks";
import { back } from "@/lib/nav";
import { run } from "@/lib/ui";
import { BottomBar, Button, Card, Field, Loading, Segmented, Stepper, TextArea, TextField, cn } from "@/components/ui";
import { ImagePicker } from "@/components/image-picker";
import type { Product } from "@/lib/types";
import { PRODUCT_CATEGORIES } from "@shared/constants";

const CATS = Object.entries(PRODUCT_CATEGORIES);
const money = (c: number | null | undefined) => (c ? String(c / 100) : "");
const cents = (s: string) => (s ? Math.round(Number(s) * 100) : 0);
const split = (s: string) => s.split(/[,，\s]+/).map((x) => x.trim()).filter(Boolean);

export default function ProductEdit() {
  const { id } = useParams();
  const [loaded, setLoaded] = useState(!id);
  const [f, setF] = useState({ title: "", subtitle: "", images: [] as string[], category: "culture", stock: 100, delivery: ["express"] as string[], detail: "", status: "on" as "on" | "off" });
  const [t, setT] = useState({ price: "", origin: "", stub: "", sizes: "", colors: "", tags: "" });
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!id) return;
    api<Product[]>("/merchant/products").then((list) => {
      const p = list.find((x) => x.id === Number(id));
      if (p) {
        setF({ title: p.title, subtitle: p.subtitle ?? "", images: p.images.filter((i) => !i.startsWith("emoji:")), category: p.category, stock: p.stock, delivery: p.delivery, detail: p.detail ?? "", status: p.status as "on" | "off" });
        setT({ price: money(p.price), origin: money(p.originPrice), stub: money(p.stubDiscount), sizes: p.specs.sizes.join(","), colors: p.specs.colors.join(","), tags: p.tags.join(",") });
      }
      setLoaded(true);
    });
  }, [id]);
  if (!loaded) return <Loading />;
  const catIdx = Math.max(0, CATS.findIndex(([k]) => k === f.category));
  return (
    <View className="px-3 pt-3">
      <Card className="px-4 py-2">
        <Field label="商品图片" hint="第一张为主图，最多 9 张">
          <ImagePicker value={f.images} onChange={(v) => setF({ ...f, images: v })} max={9} />
        </Field>
        <Field label="商品名称" required>
          <TextField value={f.title} onChange={(v) => setF({ ...f, title: v })} maxLength={40} counter />
        </Field>
        <Field label="卖点副标题">
          <TextField value={f.subtitle} onChange={(v) => setF({ ...f, subtitle: v })} maxLength={40} />
        </Field>
        <Field label="商品类目" required>
          <Picker mode="selector" range={CATS.map(([, l]) => l)} value={catIdx} onChange={(e) => setF({ ...f, category: CATS[Number(e.detail.value)][0] })}>
            <View className="flex h-10 items-center rounded-lg border border-solid border-gray-200 px-3 text-[14px]">{CATS[catIdx][1]} ▾</View>
          </Picker>
        </Field>
        <Field label="商品标签" hint="逗号分隔">
          <TextField value={t.tags} onChange={(v) => setT({ ...t, tags: v })} />
        </Field>
      </Card>
      <Card className="mt-3 px-4 py-2">
        <Field label="售价（元）" required>
          <TextField value={t.price} type="digit" onChange={(v) => setT({ ...t, price: v })} />
        </Field>
        <Field label="划线价（元）">
          <TextField value={t.origin} type="digit" onChange={(v) => setT({ ...t, origin: v })} placeholder="选填" />
        </Field>
        <Field label="票根立减" hint="持有赛事票根的用户下单自动减免">
          <TextField value={t.stub} type="digit" onChange={(v) => setT({ ...t, stub: v })} placeholder="0 表示不参与" />
        </Field>
        <Field label="库存" required>
          <Stepper value={f.stock} onChange={(v) => setF({ ...f, stock: v })} min={0} max={99999} step={10} />
        </Field>
        <Field label="尺码规格" hint="逗号分隔，如 S,M,L">
          <TextField value={t.sizes} onChange={(v) => setT({ ...t, sizes: v })} />
        </Field>
        <Field label="颜色规格" hint="逗号分隔">
          <TextField value={t.colors} onChange={(v) => setT({ ...t, colors: v })} />
        </Field>
        <Field label="配送方式" required>
          <View className="flex gap-2">
            {(
              [
                ["express", "快递"],
                ["pickup", "到店自提"],
              ] as const
            ).map(([k, l]) => {
              const on = f.delivery.includes(k);
              return (
                <Text key={k} className={cn("rounded-lg border border-solid px-4 py-2 text-[13px]", on ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")} onClick={() => setF({ ...f, delivery: on ? f.delivery.filter((x) => x !== k) : [...f.delivery, k] })}>
                  {l}
                </Text>
              );
            })}
          </View>
        </Field>
        <Field label="上架状态">
          <Segmented
            value={f.status}
            onChange={(v) => setF({ ...f, status: v })}
            options={[
              { value: "on", label: "上架" },
              { value: "off", label: "暂不上架" },
            ]}
          />
        </Field>
      </Card>
      <Card className="mt-3 p-4">
        <View className="mb-2 font-semibold">商品详情</View>
        <TextArea value={f.detail} onChange={(v) => setF({ ...f, detail: v })} maxLength={2000} className="h-40" />
      </Card>
      <BottomBar>
        <Button
          size="lg"
          className="w-full"
          loading={busy}
          disabled={!f.title || !t.price || !f.delivery.length}
          onClick={async () => {
            setBusy(true);
            const body = { ...f, subtitle: f.subtitle || undefined, detail: f.detail || undefined, price: cents(t.price), originPrice: t.origin ? cents(t.origin) : null, stubDiscount: cents(t.stub), specs: { sizes: split(t.sizes), colors: split(t.colors) }, tags: split(t.tags) };
            const r = await run(() => (id ? api(`/merchant/products/${id}`, { method: "PUT", body }) : api("/merchant/products", { body })), { success: "商品已保存" });
            setBusy(false);
            if (r) back("/package-merchant/pages/products/index");
          }}
        >
          保存商品
        </Button>
      </BottomBar>
    </View>
  );
}
