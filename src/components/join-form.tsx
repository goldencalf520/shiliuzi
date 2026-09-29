"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { api } from "@/lib/api";
import { Button, Field, ImagePicker, Segmented, TextInput, useAction } from "./client";

const LICENSES = {
  merchant: ["营业执照", "法人身份证（正面）", "法人身份证（反面）", "食品经营许可证"],
  organizer: ["营业执照", "法人身份证（正面）", "法人身份证（反面）", "赛事承办资质"],
};

export function JoinForm({ type, initialPhone }: { type: "merchant" | "organizer"; initialPhone: string }) {
  const router = useRouter();
  const [f, setF] = useState({
    kind: "individual" as "individual" | "company" | "brand",
    name: "",
    category: "",
    address: "",
    contactName: "",
    contactPhone: initialPhone,
    bank: "",
    account: "",
  });
  const [lic, setLic] = useState<Record<string, string[]>>({});
  const [submit, pending] = useAction(
    () =>
      api("/orgs", {
        body: {
          type,
          kind: f.kind,
          name: f.name,
          category: f.category,
          address: f.address,
          contactName: f.contactName,
          contactPhone: f.contactPhone,
          licenses: LICENSES[type].filter((n) => lic[n]?.length).map((n) => ({ name: n, image: lic[n][0] })),
          bank: { method: f.kind === "individual" ? "对私账户" : "对公账户", bank: f.bank, account: f.account },
        },
      }),
    { success: "申请已提交，请等待审核" },
  );
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });
  return (
    <div className="mt-3 space-y-3">
      <div className="rounded-card bg-white px-4 py-2 shadow-card">
        <p className="pt-2 font-bold">主体信息</p>
        <Field label="主体类型" required>
          <Segmented
            size="sm"
            value={f.kind}
            onChange={(v) => setF({ ...f, kind: v })}
            options={[
              { value: "individual", label: "个体工商户" },
              { value: "company", label: "企业" },
              { value: "brand", label: "品牌" },
            ]}
          />
        </Field>
        <Field label={type === "merchant" ? "店铺名称" : "主体名称"} required>
          <TextInput value={f.name} onChange={set("name")} maxLength={40} placeholder={type === "merchant" ? "如：石榴籽水果铺" : "如：石榴籽体育"} />
        </Field>
        <Field label="经营类目" required>
          <TextInput value={f.category} onChange={set("category")} placeholder={type === "merchant" ? "如：水果生鲜 > 水果" : "如：赛事运营"} />
        </Field>
        <Field label="经营地址" required>
          <TextInput value={f.address} onChange={set("address")} placeholder="详细地址" />
        </Field>
      </div>
      <div className="rounded-card bg-white p-4 shadow-card">
        <p className="mb-3 font-bold">资质材料</p>
        <div className="grid grid-cols-2 gap-3">
          {LICENSES[type].map((n) => (
            <div key={n}>
              <ImagePicker value={lic[n] ?? []} onChange={(v) => setLic({ ...lic, [n]: v })} tileClassName="h-24 w-full" className="[&>*]:w-full" label="上传" />
              <p className="mt-1 text-center text-xs text-muted">{n}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-card bg-white px-4 py-2 shadow-card">
        <p className="pt-2 font-bold">结算账户与联系人</p>
        <Field label="开户银行" required>
          <TextInput value={f.bank} onChange={set("bank")} placeholder="如：中国建设银行北京望京支行" />
        </Field>
        <Field label="银行账号" required>
          <TextInput value={f.account} onChange={set("account")} inputMode="numeric" placeholder="银行账号" />
        </Field>
        <Field label="联系人" required>
          <TextInput value={f.contactName} onChange={set("contactName")} placeholder="联系人姓名" />
        </Field>
        <Field label="手机号码" required>
          <TextInput value={f.contactPhone} onChange={set("contactPhone")} inputMode="numeric" maxLength={11} />
        </Field>
      </div>
      <Button
        size="lg"
        className="w-full"
        loading={pending}
        disabled={!f.name || !f.contactName || !f.bank || !f.account || !Object.values(lic).some((v) => v.length)}
        onClick={async () => {
          if (await submit()) router.refresh();
        }}
      >
        提交入驻申请
      </Button>
      <p className="text-center text-xs text-muted">至少上传 1 项资质材料；提交后平台将在 1-3 个工作日内完成审核</p>
    </div>
  );
}
