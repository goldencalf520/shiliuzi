import Taro from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { useMe } from "@/lib/session";
import { run } from "@/lib/ui";
import { Button, Card, Field, Loading, Mascot, Segmented, TextField, cn } from "@/components/ui";
import { ImagePicker } from "@/components/image-picker";
import type { Org } from "@/lib/types";
import { MERCHANT_KINDS, ORG_TYPES, type MerchantKind } from "@shared/constants";
import { fmt } from "@shared/format";

const LICENSES = {
  merchant: ["营业执照", "法人身份证（正面）", "法人身份证（反面）", "食品经营许可证"],
  organizer: ["营业执照", "法人身份证（正面）", "法人身份证（反面）", "赛事承办资质"],
};

export default function Join() {
  const params = useParams();
  const [type, setType] = useState<"merchant" | "organizer">(params.type === "organizer" ? "organizer" : "merchant");
  const [editing, setEditing] = useState(false);
  const { me } = useMe();
  const { data: orgs, loading, reload } = usePageData(() => api<Org[]>("/orgs"));
  const [f, setF] = useState({ kind: "individual" as "individual" | "company" | "brand", name: "", category: "", address: "", contactName: "", contactPhone: "", bank: "", account: "" });
  const [lic, setLic] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  if (loading && !orgs) return <Loading />;
  const org = orgs?.find((o) => o.type === type);
  const label = ORG_TYPES[type];

  if (org && !(org.status === "rejected" && editing)) {
    const step = org.status === "approved" ? 3 : 2;
    return (
      <View className="px-3 pt-3 pb-10">
        <View className="relative overflow-hidden rounded-card border border-solid border-amber-200 bg-gradient-to-br from-amber-50 to-orange-100 p-5">
          <View className={cn("text-[30px] font-black", org.status === "rejected" ? "text-red-500" : org.status === "approved" ? "text-emerald-600" : "text-amber-700")}>
            {org.status === "pending" ? "审核中" : org.status === "approved" ? "已入驻" : org.status === "rejected" ? "未通过" : "已停用"}
          </View>
          <View className="mt-2 w-[65%] text-[14px] text-gray-700">
            {org.status === "pending" ? "我们正在审核您的入驻申请，预计 1-3 个工作日内完成" : org.status === "rejected" ? `驳回原因：${org.rejectReason ?? "资料不完整"}` : "恭喜！您已完成入驻，可以开始经营了"}
          </View>
          <Mascot size={88} className="absolute top-3 right-3" />
          <View className="mt-5 flex rounded-xl bg-white p-3 text-center text-[12px]">
            {[
              ["提交成功", fmt(org.createdAt, "MM-DD HH:mm")],
              ["审核中", "1-3 个工作日"],
              ["入驻开通", "开通后即可营业"],
            ].map(([t, d], i) => (
              <View key={t} className="flex flex-1 flex-col items-center">
                <View className={cn("flex h-6 w-6 items-center justify-center rounded-full text-[12px] text-white", i + 1 < step || org.status === "approved" ? "bg-blue-500" : i + 1 === step ? "bg-blue-400" : "bg-gray-300")}>{i + 1 < step || org.status === "approved" ? "✓" : i + 1}</View>
                <Text className="mt-1.5 font-semibold">{t}</Text>
                <Text className="text-[10px] text-muted">{d}</Text>
              </View>
            ))}
          </View>
        </View>
        <Card className="mt-3 p-4 text-[13px]">
          <View className="mb-2 flex justify-between font-bold">
            <Text>{label}类型</Text>
            <Text>{MERCHANT_KINDS[org.kind as MerchantKind]}</Text>
          </View>
          {[
            ["主体名称", org.name],
            ["经营类目", org.category],
            ["经营地址", org.address],
            ["资质材料", `已上传 ${org.licenses.length} 项`],
            ["结算账户", org.bank ? `${org.bank.bank} ${org.bank.account}` : "—"],
            ["联系人", `${org.contactName} ${org.contactPhone.slice(0, 3)}****${org.contactPhone.slice(-4)}`],
          ].map(([k, v]) => (
            <View key={k ?? ""} className="flex justify-between gap-4 py-1">
              <Text className="shrink-0 text-muted">{k}</Text>
              <Text className="text-right">{v}</Text>
            </View>
          ))}
        </Card>
        {org.status === "approved" ? (
          <Button variant="blue" size="lg" className="mt-4 w-full" onClick={() => go(type === "merchant" ? "/package-merchant/pages/home/index" : "/package-organizer/pages/home/index")}>
            进入{label}工作台
          </Button>
        ) : org.status === "rejected" ? (
          <Button size="lg" className="mt-4 w-full" onClick={() => setEditing(true)}>
            修改资料重新提交
          </Button>
        ) : (
          <Button variant="blue" size="lg" className="mt-4 w-full" onClick={() => Taro.makePhoneCall({ phoneNumber: "4008888888" }).catch(() => {})}>
            联系平台客服
          </Button>
        )}
      </View>
    );
  }

  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  return (
    <View className="px-3 pt-3 pb-10">
      <View className="relative overflow-hidden rounded-card bg-gradient-to-r from-brand-500 to-brand-400 p-5 text-white">
        <View className="w-[75%] text-[20px] font-black">{type === "merchant" ? "用票根拉新客，让生意更火爆" : "发布赛事，高效管理报名票务"}</View>
        <Mascot size={70} className="absolute -right-1 -bottom-2" />
      </View>
      <View className="mt-2 flex gap-2 text-[13px]">
        {(["merchant", "organizer"] as const).map((t) => (
          <View key={t} className={cn("flex-1 rounded-xl py-2 text-center", type === t ? "bg-brand-500 text-white" : "bg-white")} onClick={() => setType(t)}>
            我是{ORG_TYPES[t]}
          </View>
        ))}
      </View>
      <Card className="mt-3 px-4 py-2">
        <Field label="主体类型" required>
          <Segmented
            size="sm"
            value={f.kind}
            onChange={(v) => setF({ ...f, kind: v })}
            options={[
              { value: "individual", label: "个体户" },
              { value: "company", label: "企业" },
              { value: "brand", label: "品牌" },
            ]}
          />
        </Field>
        <Field label={type === "merchant" ? "店铺名称" : "主体名称"} required>
          <TextField value={f.name} onChange={set("name")} maxLength={40} />
        </Field>
        <Field label="经营类目" required>
          <TextField value={f.category} onChange={set("category")} placeholder={type === "merchant" ? "如：水果生鲜" : "如：赛事运营"} />
        </Field>
        <Field label="经营地址" required>
          <TextField value={f.address} onChange={set("address")} />
        </Field>
      </Card>
      <Card className="mt-3 p-4">
        <View className="mb-3 font-bold">资质材料</View>
        <View className="flex flex-wrap justify-between">
          {LICENSES[type].map((n) => (
            <View key={n} className="mb-3 w-[48%]">
              <ImagePicker value={lic[n] ?? []} onChange={(v) => setLic({ ...lic, [n]: v })} tileClassName="h-24 w-full" label="上传" />
              <View className="mt-1 text-center text-[12px] text-muted">{n}</View>
            </View>
          ))}
        </View>
      </Card>
      <Card className="mt-3 px-4 py-2">
        <Field label="开户银行" required>
          <TextField value={f.bank} onChange={set("bank")} />
        </Field>
        <Field label="银行账号" required>
          <TextField value={f.account} onChange={set("account")} type="number" />
        </Field>
        <Field label="联系人" required>
          <TextField value={f.contactName} onChange={set("contactName")} />
        </Field>
        <Field label="手机号码" required>
          <TextField value={f.contactPhone || me?.phone || ""} onChange={set("contactPhone")} type="number" maxLength={11} />
        </Field>
      </Card>
      <Button
        size="lg"
        className="mt-4 w-full"
        loading={busy}
        disabled={!f.name || !f.contactName || !f.bank || !f.account || !Object.values(lic).some((v) => v.length)}
        onClick={async () => {
          setBusy(true);
          const r = await run(
            () =>
              api("/orgs", {
                body: {
                  type,
                  kind: f.kind,
                  name: f.name,
                  category: f.category,
                  address: f.address,
                  contactName: f.contactName,
                  contactPhone: f.contactPhone || me?.phone,
                  licenses: LICENSES[type].filter((n) => lic[n]?.length).map((n) => ({ name: n, image: lic[n][0] })),
                  bank: { method: f.kind === "individual" ? "对私账户" : "对公账户", bank: f.bank, account: f.account },
                },
              }),
            { success: "申请已提交，请等待审核" },
          );
          setBusy(false);
          if (r) {
            setEditing(false);
            reload();
          }
        }}
      >
        提交入驻申请
      </Button>
    </View>
  );
}
