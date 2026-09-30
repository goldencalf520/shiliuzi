import Taro from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { confirm, run } from "@/lib/ui";
import { Badge, BottomBar, Button, Card, Empty, Field, Loading, Sheet, Switch, TextField } from "@/components/ui";
import type { Address } from "@/lib/types";
import { maskPhone } from "@shared/format";

type Form = { id?: number; name: string; phone: string; region: string; detail: string; isDefault: boolean };

export default function Addresses() {
  const { select } = useParams();
  const { data, loading, reload } = usePageData(() => api<Address[]>("/addresses"));
  const [edit, setEdit] = useState<Form | null>(null);
  const [busy, setBusy] = useState(false);
  if (loading && !data) return <Loading />;
  return (
    <View className="min-h-screen px-3 pt-3">
      {(data ?? []).length === 0 && <Empty title="暂无收货地址" />}
      {(data ?? []).map((a) => (
        <Card
          key={a.id}
          className="mb-2.5 p-4"
          onClick={() => {
            if (select === "1") {
              Taro.setStorageSync("checkout:addressId", a.id);
              Taro.navigateBack();
            }
          }}
        >
          <View className="flex items-center gap-2 font-semibold">
            {a.name} <Text className="font-normal text-muted">{maskPhone(a.phone)}</Text>
            {a.isDefault && <Badge>默认</Badge>}
          </View>
          <View className="mt-1 text-[13px] text-gray-600">
            {a.region} {a.detail}
          </View>
          <View className="mt-3 flex justify-end gap-2">
            <Button variant="outline" size="xs" onClick={() => setEdit({ ...a })}>
              编辑
            </Button>
            <Button
              variant="ghost"
              size="xs"
              onClick={async () => {
                if (!(await confirm("确定删除该地址吗？"))) return;
                if (await run(() => api(`/addresses/${a.id}`, { method: "DELETE" }), { success: "已删除" })) reload();
              }}
            >
              删除
            </Button>
          </View>
        </Card>
      ))}
      <BottomBar className="flex gap-2">
        <Button variant="outline" size="lg" className="flex-1" onClick={() => Taro.chooseAddress().then((r) => setEdit({ name: r.userName, phone: r.telNumber, region: `${r.provinceName}${r.cityName}${r.countyName}`, detail: r.detailInfo, isDefault: false })).catch(() => {})}>
          导入微信地址
        </Button>
        <Button size="lg" className="flex-1" onClick={() => setEdit({ name: "", phone: "", region: "", detail: "", isDefault: false })}>
          新增地址
        </Button>
      </BottomBar>
      <Sheet
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?.id ? "编辑地址" : "新增地址"}
        footer={
          <Button
            size="lg"
            className="w-full"
            loading={busy}
            onClick={async () => {
              setBusy(true);
              const r = await run(() => api("/addresses", { body: edit }), { success: "已保存" });
              setBusy(false);
              if (r) {
                setEdit(null);
                reload();
              }
            }}
          >
            保存地址
          </Button>
        }
      >
        {edit && (
          <View>
            <Field label="收货人">
              <TextField value={edit.name} onChange={(v) => setEdit({ ...edit, name: v })} placeholder="姓名" />
            </Field>
            <Field label="手机号">
              <TextField value={edit.phone} type="number" maxLength={11} onChange={(v) => setEdit({ ...edit, phone: v.replace(/\D/g, "") })} placeholder="手机号" />
            </Field>
            <Field label="所在地区">
              <TextField value={edit.region} onChange={(v) => setEdit({ ...edit, region: v })} placeholder="如：广东省广州市天河区" />
            </Field>
            <Field label="详细地址">
              <TextField value={edit.detail} onChange={(v) => setEdit({ ...edit, detail: v })} placeholder="街道、门牌号等" />
            </Field>
            <View className="flex items-center justify-between py-3">
              <Text className="text-[14px]">设为默认地址</Text>
              <Switch checked={edit.isDefault} onChange={(v) => setEdit({ ...edit, isDefault: v })} />
            </View>
          </View>
        )}
      </Sheet>
    </View>
  );
}
