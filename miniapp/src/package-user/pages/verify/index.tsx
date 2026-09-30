import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { useParams } from "@/lib/hooks";
import { go, replace } from "@/lib/nav";
import { refreshMe, useMe } from "@/lib/session";
import { run } from "@/lib/ui";
import { Button, Card, Icon, Loading, Mascot, Switch, TextField, cn } from "@/components/ui";
import { isValidIdNo } from "@shared/idcard";
import { fmt, maskName } from "@shared/format";

export default function Verify() {
  const { next } = useParams();
  const { me, ready } = useMe();
  const [name, setName] = useState("");
  const [idNo, setIdNo] = useState("");
  const [face, setFace] = useState(true);
  const [step, setStep] = useState<1 | 2>(1);
  const [busy, setBusy] = useState(false);
  if (!ready) return <Loading />;
  if (!me) {
    return (
      <View className="p-6">
        <Button size="lg" className="w-full" onClick={() => go("/pages/login/index?next=/package-user/pages/verify/index")}>
          请先登录
        </Button>
      </View>
    );
  }
  if (me.realName) {
    return (
      <View className="min-h-screen bg-gradient-to-b from-emerald-50 to-page px-4 pt-3">
        <View className="relative overflow-hidden rounded-card bg-white p-6 shadow-card">
          <Icon name="circle-check" size={40} color="#10b981" />
          <View className="mt-2 text-[28px] font-black text-emerald-600">已认证</View>
          <View className="text-[13px] text-muted">当前认证状态</View>
          <Mascot size={100} mood="cheer" className="absolute top-4 right-3" />
        </View>
        <Card className="mt-3 px-5">
          {[
            ["姓名", maskName(me.realName)],
            ["身份证", me.idNoMasked],
            ["人脸状态", me.faceVerified ? "已核验 ✓" : "未核验"],
            ["认证时间", fmt(me.realNameAt, "YYYY-MM-DD HH:mm")],
          ].map(([k, v]) => (
            <View key={k ?? ""} className="flex justify-between border-0 border-b border-solid border-line py-4 text-[15px]">
              <Text>{k}</Text>
              <Text>{v}</Text>
            </View>
          ))}
        </Card>
        <View className="mt-3 rounded-xl bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700">✓ 认证成功后，系统已自动创建“本人”报名人关系。</View>
        <Button size="lg" className="mt-4 w-full bg-none bg-emerald-500 shadow-none" onClick={() => (next ? replace(next) : go("/package-user/pages/participants/index"))}>
          {next ? "继续报名" : "返回报名人管理"}
        </Button>
      </View>
    );
  }
  const valid = name.length >= 2 && isValidIdNo(idNo);
  return (
    <View className="min-h-screen bg-brand-soft px-4 pt-3 pb-10">
      <View className="relative overflow-hidden rounded-card bg-white p-5 shadow-card">
        <View className="text-[13px] text-muted">当前认证状态</View>
        <View className="mt-1 text-[28px] font-black text-brand-500">未认证</View>
        <View className="mt-3 w-[62%] text-[13px] leading-relaxed text-gray-600">完成实名认证后可创建本人报名者档案并参与票证报名。</View>
        <Mascot size={100} className="absolute top-4 right-2" />
      </View>
      <Card className="mt-3 p-5">
        <View className="mb-5 flex items-center justify-center gap-3 text-[14px]">
          <Text className="font-semibold">① 发起认证</Text>
          <Text className="text-gray-300">------</Text>
          <Text className={cn(step === 2 ? "font-semibold" : "text-muted")}>② 确认认证</Text>
        </View>
        {step === 1 ? (
          <View>
            <View className="mb-2 font-semibold">👤 真实姓名</View>
            <TextField value={name} onChange={(v) => setName(v.trim())} placeholder="请输入真实姓名" className="h-12 bg-gray-50" />
            <View className="mt-4 mb-2 font-semibold">🪪 身份证号</View>
            <TextField value={idNo} onChange={(v) => setIdNo(v.toUpperCase().replace(/[^0-9X]/g, "").slice(0, 18))} type="idcard" maxLength={18} placeholder="请输入18位身份证号" className="h-12 bg-gray-50" />
            {idNo.length === 18 && !isValidIdNo(idNo) && <View className="mt-1 text-[12px] text-red-500">身份证号校验不通过，请检查</View>}
            <View className="mt-4 flex items-center gap-3 border-0 border-b border-solid border-line pb-4">
              <Icon name="scan-face" size={22} color="#fc2a74" />
              <View className="flex-1">
                <View className="font-semibold">模拟人脸核验</View>
                <View className="text-[12px] text-muted">开启后将通过人脸核验确认是本人操作</View>
              </View>
              <Switch checked={face} onChange={setFace} />
            </View>
            <View className="mt-3 rounded-lg bg-brand-50 px-3 py-2 text-[12px] text-brand-500">🛡 我们将严格保护您的个人信息，仅用于实名认证</View>
            <Button size="lg" className="mt-4 w-full" disabled={!valid} onClick={() => setStep(2)}>
              开始认证
            </Button>
          </View>
        ) : (
          <View className="text-center">
            <View className="mx-auto flex h-32 w-32 items-center justify-center rounded-full bg-brand-50">
              <Icon name="scan-face" size={64} color="#ff5c8f" />
            </View>
            <View className="mt-4 text-[13px] text-muted">{face ? "演示环境：点击下方按钮模拟完成人脸核验" : "请确认身份信息无误"}</View>
            <View className="mt-4 rounded-xl bg-gray-50 p-3 text-left text-[14px]">
              <View>姓名：{name}</View>
              <View>
                证件号：{idNo.slice(0, 4)}**********{idNo.slice(-4)}
              </View>
            </View>
            <View className="mt-4 flex gap-3">
              <Button variant="ghost" className="flex-1" onClick={() => setStep(1)}>
                返回修改
              </Button>
              <Button
                className="flex-1"
                loading={busy}
                onClick={async () => {
                  setBusy(true);
                  const r = await run(() => api("/me/realname", { body: { name, idNo, face } }), { success: "实名认证成功" });
                  setBusy(false);
                  if (r) await refreshMe();
                }}
              >
                确认认证
              </Button>
            </View>
          </View>
        )}
      </Card>
    </View>
  );
}
