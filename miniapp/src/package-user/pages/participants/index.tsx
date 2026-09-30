import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { useMe } from "@/lib/session";
import { confirm, run, toast } from "@/lib/ui";
import { Badge, BottomBar, Button, Card, Field, Loading, Mascot, Segmented, Sheet, TextField, cn } from "@/components/ui";
import type { Participant } from "@/lib/types";
import { PARTICIPANT_VERIFY, RELATIONS, type ParticipantVerify, type Relation } from "@shared/constants";
import { isValidIdNo } from "@shared/idcard";
import { fmt, maskName, maskPhone } from "@shared/format";

export default function Participants() {
  const { me } = useMe();
  const { data, loading, reload } = usePageData(() => api<Participant[]>("/participants"));
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ name: "", idNo: "", phone: "", code: "", relation: "family" as "family" | "friend" });
  const [cool, setCool] = useState(0);
  const [busy, setBusy] = useState(false);
  if (loading && !data) return <Loading />;
  const send = async () => {
    const r = await run(() => api<{ demoCode: string }>("/auth/sms", { body: { phone: f.phone } }));
    if (!r) return;
    setF((x) => ({ ...x, code: r.demoCode }));
    toast(`演示验证码 ${r.demoCode} 已自动填充`);
    setCool(60);
    const t = setInterval(() => setCool((c) => (c <= 1 ? (clearInterval(t), 0) : c - 1)), 1000);
  };
  return (
    <View className="min-h-screen">
      <View className="bg-gradient-to-b from-brand-400 to-page px-3 pt-3 pb-1">
        <Card className="relative overflow-hidden p-4">
          <View className="flex items-center gap-2 font-bold">账号实名信息 {me?.realName ? <Badge tone="green">已实名</Badge> : <Badge tone="gray">未实名</Badge>}</View>
          {me?.realName ? (
            <View className="mt-3 text-[13px]">
              <View>实名姓名　{maskName(me.realName)}</View>
              <View className="mt-1">身份证号　{me.idNoMasked}</View>
              <View className="mt-1">认证时间　{fmt(me.realNameAt, "YYYY-MM-DD HH:mm")}</View>
            </View>
          ) : (
            <View className="mt-2 text-[13px] text-muted">完成实名认证后，将自动创建“本人”报名人。</View>
          )}
          <Mascot size={80} className="absolute top-3 right-3" />
        </Card>
      </View>
      <View className="px-3 pt-2">
        {(data ?? []).map((p) => (
          <Card key={p.id} className="mb-3 p-4">
            <View className="flex items-center gap-2">
              <Text className="text-[20px]">{p.gender === "female" ? "👧" : "👦"}</Text>
              <Text className="text-[17px] font-bold">{maskName(p.name)}</Text>
              <Badge tone={p.relation === "self" ? "brand" : p.relation === "family" ? "orange" : "blue"}>{RELATIONS[p.relation as Relation]}</Badge>
              {p.isDefault && <Badge>默认</Badge>}
              <Badge tone={p.verifyStatus === "verified" ? "green" : p.verifyStatus === "verifying" ? "orange" : "gray"} className="ml-auto">
                {PARTICIPANT_VERIFY[p.verifyStatus as ParticipantVerify]}
              </Badge>
            </View>
            <View className="mt-3 pl-8 text-[13px] leading-relaxed">
              <View>身份证号　{p.idNoMasked}</View>
              <View>联系手机　{maskPhone(p.phone)}</View>
              <View className="text-muted">创建时间　{fmt(p.createdAt, "YYYY-MM-DD HH:mm")}</View>
            </View>
            {p.relation !== "self" && (
              <View className="mt-3 flex gap-2 pl-8">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  disabled={p.isDefault || p.verifyStatus !== "verified"}
                  onClick={async () => (await run(() => api(`/participants/${p.id}/default`, { body: {} }), { success: "已设为默认" })) && reload()}
                >
                  设为默认
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="flex-1"
                  onClick={async () => {
                    if (!(await confirm(`确定删除报名人「${p.name}」吗？`, { danger: true }))) return;
                    if (await run(() => api(`/participants/${p.id}`, { method: "DELETE" }), { success: "已删除" })) reload();
                  }}
                >
                  删除
                </Button>
              </View>
            )}
          </Card>
        ))}
        <View className="text-center text-[12px] text-muted">ⓘ 最多可添加 10 位报名人</View>
      </View>
      <BottomBar>
        {me?.realName ? (
          <Button size="lg" className="w-full" onClick={() => setOpen(true)}>
            添加报名人
          </Button>
        ) : (
          <Button size="lg" className="w-full" onClick={() => go("/package-user/pages/verify/index?next=/package-user/pages/participants/index")}>
            先完成实名认证
          </Button>
        )}
      </BottomBar>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="添加报名人"
        footer={
          <Button
            size="lg"
            className="w-full"
            loading={busy}
            disabled={!f.name || !isValidIdNo(f.idNo) || f.phone.length !== 11 || !f.code}
            onClick={async () => {
              setBusy(true);
              const r = await run(() => api("/participants", { body: f }), { success: "添加成功" });
              setBusy(false);
              if (r) {
                setF({ name: "", idNo: "", phone: "", code: "", relation: "family" });
                setOpen(false);
                reload();
              }
            }}
          >
            确认添加
          </Button>
        }
      >
        <Field label="姓名">
          <TextField value={f.name} onChange={(v) => setF({ ...f, name: v.trim() })} placeholder="请输入姓名" />
        </Field>
        <Field label="身份证号">
          <TextField value={f.idNo} type="idcard" maxLength={18} onChange={(v) => setF({ ...f, idNo: v.toUpperCase().replace(/[^0-9X]/g, "").slice(0, 18) })} placeholder="请输入身份证号" />
        </Field>
        <Field label="联系手机号">
          <TextField value={f.phone} type="number" maxLength={11} onChange={(v) => setF({ ...f, phone: v.replace(/\D/g, "").slice(0, 11) })} placeholder="请输入联系手机号" />
        </Field>
        <Field label="短信验证码" hint={<Text>演示环境验证码为 <Text className="font-bold text-brand-500">000000</Text></Text>}>
          <View className="flex gap-2">
            <View className="flex-1">
              <TextField value={f.code} type="number" onChange={(v) => setF({ ...f, code: v })} placeholder="验证码" />
            </View>
            <View className={cn("flex h-10 shrink-0 items-center rounded-lg border border-solid px-3 text-[13px]", f.phone.length === 11 && cool === 0 ? "border-brand-400 text-brand-500" : "border-gray-200 text-gray-400")} onClick={() => f.phone.length === 11 && cool === 0 && send()}>
              {cool > 0 ? `${cool}s` : "获取验证码"}
            </View>
          </View>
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
      </Sheet>
    </View>
  );
}
