"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, ImagePicker, Segmented, SelectInput, Stepper, TextArea, TextInput, useAction } from "./client";
import { cn } from "./ui";
import { PRODUCT_CATEGORIES } from "@/shared/constants";

interface V {
  title: string;
  subtitle: string;
  images: string[];
  category: string;
  tags: string[];
  price: number;
  originPrice: number | null;
  stubDiscount: number;
  specs: { sizes: string[]; colors: string[] };
  stock: number;
  delivery: string[];
  detail: string;
  status: "on" | "off";
}

const money = (c: number | null) => (c ? String(c / 100) : "");
const cents = (s: string) => (s ? Math.round(Number(s) * 100) : 0);

export function ProductForm({ id, initial }: { id?: number; initial?: V }) {
  const router = useRouter();
  const [f, setF] = useState<V>(initial ?? { title: "", subtitle: "", images: [], category: "culture", tags: [], price: 0, originPrice: null, stubDiscount: 0, specs: { sizes: [], colors: [] }, stock: 100, delivery: ["express"], detail: "", status: "on" });
  const [price, setPrice] = useState(money(f.price));
  const [origin, setOrigin] = useState(money(f.originPrice));
  const [stub, setStub] = useState(money(f.stubDiscount));
  const [sizes, setSizes] = useState(f.specs.sizes.join(","));
  const [colors, setColors] = useState(f.specs.colors.join(","));
  const [tags, setTags] = useState(f.tags.join(","));
  const split = (s: string) => s.split(/[,，\s]+/).map((x) => x.trim()).filter(Boolean);
  const [save, pending] = useAction(
    () => {
      const body = { ...f, price: cents(price), originPrice: origin ? cents(origin) : null, stubDiscount: cents(stub), specs: { sizes: split(sizes), colors: split(colors) }, tags: split(tags), subtitle: f.subtitle || undefined, detail: f.detail || undefined };
      return id ? api(`/merchant/products/${id}`, { method: "PUT", body }) : api("/merchant/products", { body });
    },
    { success: "商品已保存", refresh: false },
  );
  return (
    <div className="space-y-3 px-3 pt-2 pb-28">
      <div className="rounded-card bg-white px-4 py-2 shadow-card">
        <Field label="商品图片" hint="第一张为主图，最多 9 张">
          <ImagePicker value={f.images.filter((i) => !i.startsWith("emoji:"))} onChange={(v) => setF({ ...f, images: v })} max={9} />
        </Field>
        <Field label="商品名称" required>
          <TextInput value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} maxLength={40} counter />
        </Field>
        <Field label="卖点副标题">
          <TextInput value={f.subtitle} onChange={(e) => setF({ ...f, subtitle: e.target.value })} maxLength={40} placeholder="如：吸汗速干 | 限定款" />
        </Field>
        <Field label="商品类目" required>
          <SelectInput value={f.category} onChange={(e) => setF({ ...f, category: e.target.value })}>
            {Object.entries(PRODUCT_CATEGORIES).map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label="商品标签" hint="逗号分隔，如：赛事限定,民族好物">
          <TextInput value={tags} onChange={(e) => setTags(e.target.value)} />
        </Field>
      </div>
      <div className="rounded-card bg-white px-4 py-2 shadow-card">
        <Field label="售价（元）" required>
          <TextInput value={price} inputMode="decimal" onChange={(e) => setPrice(e.target.value.replace(/[^\d.]/g, ""))} />
        </Field>
        <Field label="划线价（元）">
          <TextInput value={origin} inputMode="decimal" onChange={(e) => setOrigin(e.target.value.replace(/[^\d.]/g, ""))} placeholder="选填" />
        </Field>
        <Field label="票根立减（元）" hint="持有石榴籽赛事票根的用户下单自动减免，用票根拉新客">
          <TextInput value={stub} inputMode="decimal" onChange={(e) => setStub(e.target.value.replace(/[^\d.]/g, ""))} placeholder="0 表示不参与票根福利" />
        </Field>
        <Field label="库存" required>
          <Stepper value={f.stock} onChange={(v) => setF({ ...f, stock: v })} min={0} max={99999} step={10} />
        </Field>
        <Field label="尺码规格" hint="逗号分隔，如 S,M,L,XL">
          <TextInput value={sizes} onChange={(e) => setSizes(e.target.value)} />
        </Field>
        <Field label="颜色规格" hint="逗号分隔，如 白色,粉色">
          <TextInput value={colors} onChange={(e) => setColors(e.target.value)} />
        </Field>
        <Field label="配送方式" required>
          <div className="flex gap-2">
            {(
              [
                ["express", "快递"],
                ["pickup", "到店自提"],
              ] as const
            ).map(([k, l]) => {
              const on = f.delivery.includes(k);
              return (
                <button key={k} type="button" onClick={() => setF({ ...f, delivery: on ? f.delivery.filter((x) => x !== k) : [...f.delivery, k] })} className={cn("h-9 rounded-lg border px-4 text-[13px]", on ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")}>
                  {l}
                </button>
              );
            })}
          </div>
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
      </div>
      <div className="rounded-card bg-white p-4 shadow-card">
        <p className="mb-2 font-semibold">商品详情</p>
        <TextArea value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} maxLength={2000} className="h-40" placeholder="介绍商品材质、尺寸、卖点…" />
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5">
        <Button
          size="lg"
          className="w-full"
          loading={pending}
          disabled={!f.title || !price}
          onClick={async () => {
            if ((await save()) !== undefined) {
              router.replace("/merchant/products");
              router.refresh();
            }
          }}
        >
          保存商品
        </Button>
      </div>
    </div>
  );
}
