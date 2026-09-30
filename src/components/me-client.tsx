"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { ShieldCheck, ScanFace } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Field, Segmented, Sheet, Switch, TextInput, confirmDialog, toast, useAction } from "./client";
import { cn } from "./ui";

export function LogoutButton({ children, to = "/ticketing", className }: { children: ReactNode; to?: string; className?: string }) {
  const router = useRouter();
  return (
    <button
      className={className ?? "flex w-full items-center gap-3 py-3.5 text-[14px]"}
      onClick={async () => {
        if (!(await confirmDialog("确定退出登录吗？"))) return;
        await api("/auth/logout", { body: {} });
        router.replace(to);
        router.refresh();
      }}
    >
      {children}
    </button>
  );
}

/* ── 实名认证 ── */
export function RealnameForm({ next }: { next?: string }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [idNo, setIdNo] = useState("");
  const [face, setFace] = useState(true);
  const [step, setStep] = useState<1 | 2>(1);
  const [submit, pending] = useAction(() => api("/me/realname", { body: { name, idNo, face } }), { success: "实名认证成功" });
  return (
    <div className="rounded-card bg-white p-5 shadow-card">
      <div className="mb-5 flex items-center justify-center gap-3 text-[14px]">
        <span className="flex items-center gap-1.5 font-semibold">
          <span className="flex h-5 w-5 items-center justify-center rounded-full bg-brand-500 text-xs text-white">1</span>发起认证
        </span>
        <span className="h-px w-16 border-t border-dashed border-gray-300" />
        <span className={cn("flex items-center gap-1.5", step === 2 ? "font-semibold" : "text-muted")}>
          <span className={cn("flex h-5 w-5 items-center justify-center rounded-full text-xs text-white", step === 2 ? "bg-brand-500" : "bg-gray-300")}>2</span>确认认证
        </span>
      </div>
      {step === 1 ? (
        <div className="space-y-4">
          <div>
            <p className="mb-2 font-semibold">👤 真实姓名</p>
            <TextInput value={name} onChange={(e) => setName(e.target.value.trim())} placeholder="请输入真实姓名" className="h-12 bg-gray-50" />
          </div>
          <div>
            <p className="mb-2 font-semibold">🪪 身份证号</p>
            <TextInput value={idNo} onChange={(e) => setIdNo(e.target.value.toUpperCase().replace(/[^0-9X]/g, "").slice(0, 18))} placeholder="请输入18位身份证号" className="h-12 bg-gray-50" />
          </div>
          <div className="flex items-center gap-3 border-b border-line pb-4">
            <ScanFace className="text-brand-500" />
            <div className="flex-1">
              <p className="font-semibold">模拟人脸核验</p>
              <p className="text-xs text-muted">开启后将通过人脸核验确认是本人操作</p>
            </div>
            <Switch checked={face} onChange={setFace} />
          </div>
          <p className="flex items-center gap-1.5 rounded-lg bg-brand-50 px-3 py-2 text-xs text-brand-500">
            <ShieldCheck size={14} /> 我们将严格保护您的个人信息，仅用于实名认证
          </p>
          <Button size="lg" className="w-full" disabled={name.length < 2 || idNo.length !== 18} onClick={() => setStep(2)}>
            开始认证
          </Button>
        </div>
      ) : (
        <div className="space-y-4 text-center">
          <div className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-brand-50 ring-4 ring-brand-100">
            <ScanFace size={64} className="text-brand-400" />
          </div>
          <p className="text-sm text-muted">{face ? "演示环境：点击下方按钮模拟完成人脸核验" : "请确认身份信息无误"}</p>
          <div className="rounded-xl bg-gray-50 p-3 text-left text-[14px]">
            <p>姓名：{name}</p>
            <p>证件号：{idNo.slice(0, 4)}**********{idNo.slice(-4)}</p>
          </div>
          <div className="flex gap-3">
            <Button variant="ghost" className="flex-1" onClick={() => setStep(1)}>
              返回修改
            </Button>
            <Button
              className="flex-1"
              loading={pending}
              onClick={async () => {
                if (await submit()) router.replace(next || "/me/verify");
              }}
            >
              确认认证
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ── 添加报名人 ── */
export function AddParticipantSheet({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone?: () => void }) {
  const [f, setF] = useState({ name: "", idNo: "", phone: "", code: "", relation: "family" as "family" | "friend" });
  const [cool, setCool] = useState(0);
  const [submit, pending] = useAction(() => api("/participants", { body: f }), { success: "添加成功" });
  const send = async () => {
    try {
      const r = await api<{ demoCode: string }>("/auth/sms", { body: { phone: f.phone } });
      setF((x) => ({ ...x, code: r.demoCode }));
      setCool(60);
      const t = setInterval(() => setCool((c) => (c <= 1 ? (clearInterval(t), 0) : c - 1)), 1000);
    } catch (e) {
      toast(e instanceof Error ? e.message : "发送失败", "error");
    }
  };
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title="添加报名人"
      footer={
        <Button
          size="lg"
          className="w-full"
          loading={pending}
          onClick={async () => {
            if (await submit()) {
              setF({ name: "", idNo: "", phone: "", code: "", relation: "family" });
              onDone?.();
              onClose();
            }
          }}
        >
          确认添加
        </Button>
      }
    >
      <Field label="姓名">
        <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value.trim() })} placeholder="请输入姓名" />
      </Field>
      <Field label="身份证号">
        <TextInput value={f.idNo} onChange={(e) => setF({ ...f, idNo: e.target.value.toUpperCase().replace(/[^0-9X]/g, "").slice(0, 18) })} placeholder="请输入身份证号" />
      </Field>
      <Field label="联系手机号">
        <TextInput value={f.phone} inputMode="numeric" onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 11) })} placeholder="请输入联系手机号" />
      </Field>
      <Field label="短信验证码" hint={<span>演示环境验证码为 <b className="text-brand-500">000000</b>，可自动填充</span>}>
        <div className="flex gap-2">
          <TextInput value={f.code} onChange={(e) => setF({ ...f, code: e.target.value })} placeholder="请输入短信验证码" />
          <Button variant="outline" size="md" className="shrink-0 rounded-lg" disabled={f.phone.length !== 11 || cool > 0} onClick={send}>
            {cool > 0 ? `${cool}s` : "获取验证码"}
          </Button>
        </div>
      </Field>
      <Field label="关系类型">
        <Segmented
          value={f.relation}
          onChange={(v) => setF({ ...f, relation: v })}
          options={[
            { value: "family", label: "家人" },
            { value: "friend", label: "朋友" },
          ]}
        />
      </Field>
      <p className="mt-2 text-xs text-muted">身份证号仅用于实名核验与赛事保险，平台加密存储，不会展示完整号码。</p>
    </Sheet>
  );
}

export function AddParticipantButton({ className, children }: { className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button className={className} onClick={() => setOpen(true)}>
        {children}
      </Button>
      <AddParticipantSheet open={open} onClose={() => setOpen(false)} />
    </>
  );
}

/* ── 收货地址 ── */
export function AddressForm({ initial, onDone }: { initial?: { id?: number; name: string; phone: string; region: string; detail: string; isDefault?: boolean }; onDone?: () => void }) {
  const [f, setF] = useState(initial ?? { name: "", phone: "", region: "", detail: "", isDefault: false });
  const [save, pending] = useAction(() => api("/addresses", { body: f }), { success: "地址已保存" });
  return (
    <div>
      <Field label="收货人">
        <TextInput value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="姓名" />
      </Field>
      <Field label="手机号">
        <TextInput value={f.phone} inputMode="numeric" onChange={(e) => setF({ ...f, phone: e.target.value.replace(/\D/g, "").slice(0, 11) })} placeholder="手机号" />
      </Field>
      <Field label="所在地区">
        <TextInput value={f.region} onChange={(e) => setF({ ...f, region: e.target.value })} placeholder="如：广东省广州市天河区" />
      </Field>
      <Field label="详细地址">
        <TextInput value={f.detail} onChange={(e) => setF({ ...f, detail: e.target.value })} placeholder="街道、门牌号等" />
      </Field>
      <div className="flex items-center justify-between py-3">
        <span className="text-[14px]">设为默认地址</span>
        <Switch checked={!!f.isDefault} onChange={(v) => setF({ ...f, isDefault: v })} />
      </div>
      <Button size="lg" className="mt-2 w-full" loading={pending} onClick={async () => (await save()) && onDone?.()}>
        保存地址
      </Button>
    </div>
  );
}
