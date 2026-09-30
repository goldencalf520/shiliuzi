import Taro from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { useState } from "react";
import { api } from "@/lib/api";
import { go, replace } from "@/lib/nav";
import { toast } from "@/lib/ui";
import { Badge, Button, Card, Empty, Icon, Mascot, Sheet, TextField, cn } from "./ui";
import type { IconName } from "./icon-data";
import { VERIFY_FAIL_REASONS, type VerifyFailReason } from "@shared/constants";
import { fmt } from "@shared/format";

/** In-page bottom navigation for the merchant / organizer workbenches (the native tabBar belongs to the user app) */
export function WorkbenchBar({ items, active, tone = "brand" }: { items: { key: string; label: string; icon: IconName; url: string; badge?: number }[]; active: string; tone?: "brand" | "blue" }) {
  const on = tone === "blue" ? "#0684f6" : "#fc2a74";
  return (
    <>
      <View className="h-[72px]" />
      <View className="fixed right-0 bottom-0 left-0 z-40 flex border-0 border-t border-solid border-line bg-white pt-1.5 pb-[calc(env(safe-area-inset-bottom)+6px)]">
        {items.map((it) => {
          const a = it.key === active;
          return (
            <View key={it.key} className="relative flex flex-1 flex-col items-center gap-0.5" onClick={() => !a && replace(it.url)}>
              <Icon name={it.icon} size={23} color={a ? on : "#6b7280"} strokeWidth={a ? 2.3 : 1.7} />
              <Text className={cn("text-[11px]", a ? "font-semibold" : "text-gray-500")} style={a ? { color: on } : undefined}>
                {it.label}
              </Text>
              {!!it.badge && <Text className="absolute top-0 left-1/2 ml-2 rounded-full bg-brand-500 px-1 text-[10px] leading-4 text-white">{it.badge}</Text>}
            </View>
          );
        })}
      </View>
    </>
  );
}

export const MERCHANT_TABS = [
  { key: "home", label: "工作台", icon: "layout-dashboard" as IconName, url: "/package-merchant/pages/home/index" },
  { key: "products", label: "商品", icon: "package" as IconName, url: "/package-merchant/pages/products/index" },
  { key: "orders", label: "订单", icon: "clipboard-list" as IconName, url: "/package-merchant/pages/orders/index" },
  { key: "verify", label: "核销", icon: "scan-line" as IconName, url: "/package-merchant/pages/verify/index" },
  { key: "me", label: "我的", icon: "user" as IconName, url: "/pages/me/index" },
];

export const ORGANIZER_TABS = [
  { key: "home", label: "工作台", icon: "layout-dashboard" as IconName, url: "/package-organizer/pages/home/index" },
  { key: "events", label: "赛事", icon: "trophy" as IconName, url: "/package-organizer/pages/events/index" },
  { key: "registrations", label: "报名", icon: "users-round" as IconName, url: "/package-organizer/pages/registrations/index" },
  { key: "data", label: "数据", icon: "chart-column" as IconName, url: "/package-organizer/pages/data/index" },
  { key: "me", label: "我的", icon: "user" as IconName, url: "/pages/me/index" },
];

interface Result {
  success: boolean;
  reason?: VerifyFailReason;
  message: string;
  code: string;
  holder?: string;
  verifiedAt: string;
  gate: string;
  ticket?: { title: string; typeName: string };
}

/** 扫码核销 — wx.scanCode (or manual input) → /verify, with the success / failure screens from the prototype */
export function Scanner({ as, operator, recordsUrl }: { as: "merchant" | "organizer"; operator: string; recordsUrl: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  const verify = async (text: string) => {
    setBusy(true);
    try {
      const r = await api<Result>("/verify", { body: { text, as } });
      setResult(r);
      setManual(false);
      setCode("");
      Taro.vibrateShort({ type: r.success ? "light" : "heavy" }).catch(() => {});
    } catch (e) {
      toast(e instanceof Error ? e.message : "核销失败", "error");
    } finally {
      setBusy(false);
    }
  };
  const scan = async () => {
    try {
      const r = await Taro.scanCode({ onlyFromCamera: true, scanType: ["qrCode"] });
      await verify(r.result);
    } catch (e) {
      const msg = (e as { errMsg?: string }).errMsg ?? "";
      if (!msg.includes("cancel")) setManual(true);
    }
  };
  const tone = as === "organizer" ? "from-sky-500 to-blue-600" : "from-brand-500 to-brand-600";
  const row = (icon: IconName, k: string, v: string) => (
    <View className="flex items-center gap-3 border-0 border-b border-solid border-line py-3.5 text-[14px]">
      <View className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50">
        <Icon name={icon} size={17} color="#fc2a74" />
      </View>
      <Text className="shrink-0">{k}</Text>
      <Text className="ml-auto truncate text-right text-gray-700">{v}</Text>
    </View>
  );

  if (result?.success) {
    return (
      <View className="px-4 pt-3 pb-8">
        <Card className="overflow-hidden">
          <View className="flex items-center gap-4 bg-gradient-to-br from-emerald-400 to-green-500 p-6 text-white">
            <View className="flex h-16 w-16 items-center justify-center rounded-full bg-white">
              <Icon name="circle-check" size={40} color="#10b981" />
            </View>
            <View>
              <View className="text-[28px] font-black">核销成功</View>
              <View className="text-[13px]">本次核销已完成</View>
            </View>
          </View>
          <View className="px-5">
            {row("user-round", "用户", result.holder ?? "—")}
            {row("ticket", "商品或票种", result.ticket ? `${result.ticket.title} · ${result.ticket.typeName}` : "—")}
            {row("hash", "核销码", result.code)}
            {row("clock", "核销时间", fmt(result.verifiedAt, "YYYY-MM-DD HH:mm:ss"))}
            {row("store", "核销门店", result.gate)}
            {row("user", "核销员", operator)}
          </View>
        </Card>
        <View className="mt-3 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4">
          <View className="flex-1">
            <View className="text-[20px] font-black text-emerald-600">核销成功！</View>
            <View className="text-[12px] text-emerald-700">感谢使用石榴籽核销系统</View>
          </View>
          <Mascot size={60} mood="cheer" />
        </View>
        <View className="mt-3 flex gap-2">
          {[
            { t: "继续扫码", icon: "scan-line" as IconName, c: "bg-emerald-50 text-emerald-600", color: "#059669", fn: () => (setResult(null), scan()) },
            { t: "查看记录", icon: "clipboard-list" as IconName, c: "bg-blue-50 text-blue-600", color: "#2563eb", fn: () => go(recordsUrl) },
            { t: "手动输入", icon: "keyboard" as IconName, c: "bg-orange-50 text-orange-600", color: "#ea580c", fn: () => (setResult(null), setManual(true)) },
          ].map((x) => (
            <View key={x.t} className={cn("flex flex-1 flex-col items-center rounded-2xl py-4", x.c)} onClick={x.fn}>
              <Icon name={x.icon} size={24} color={x.color} />
              <Text className="mt-1 text-[13px] font-semibold">{x.t}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  }
  if (result) {
    return (
      <View className="px-4 pt-3 pb-8">
        <View className="flex flex-col items-center rounded-3xl border border-solid border-brand-100 bg-brand-50 p-6">
          <Icon name="circle-x" size={72} color="#fc2a74" />
          <View className="mt-3 text-[26px] font-black text-brand-500">核销失败</View>
          <View className="mt-1 text-center text-[13px] text-gray-600">{result.message}</View>
          <View className="mt-4 flex gap-2">
            {(["used", "expired", "invalid"] as const).map((k) => (
              <Text key={k} className={cn("rounded-lg px-3 py-1.5 text-[13px]", result.reason === k || (k === "invalid" && result.reason === "forbidden") ? "bg-brand-500 text-white" : "bg-white text-brand-400")}>
                ⊗ {VERIFY_FAIL_REASONS[k]}
              </Text>
            ))}
          </View>
        </View>
        <Card className="mt-3 px-5">
          {row("hash", "核销码", result.code)}
          {row("clock", "扫码时间", fmt(result.verifiedAt, "YYYY-MM-DD HH:mm:ss"))}
          {row("store", "商家门店", result.gate)}
          {row("user", "操作员", operator)}
        </Card>
        <View className="mt-3 rounded-2xl bg-brand-50 p-4 text-[13px] leading-relaxed">
          <View className="mb-1 font-semibold text-brand-500">❗ 失败原因说明</View>
          <View>· 已使用：该核销码已被使用，无法重复核销。</View>
          <View>· 已过期：该核销码已超过有效期，无法核销。</View>
          <View>· 无效码：核销码不存在、已退款或不属于本门店/赛事。</View>
        </View>
        <Button size="lg" className="mt-4 w-full" onClick={() => (setResult(null), scan())}>
          重新扫码
        </Button>
        <Button variant="outline" size="lg" className="mt-3 w-full" onClick={() => Taro.makePhoneCall({ phoneNumber: "4008888888" }).catch(() => {})}>
          联系平台
        </Button>
      </View>
    );
  }
  return (
    <View className="px-4 pt-3 pb-8">
      <View className={cn("relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white", tone)}>
        <View className="text-[22px] font-black">扫码核销</View>
        <View className="mt-1 w-[68%] text-[13px]">扫描用户电子票 / 自提码二维码，完成入场或提货核销</View>
        <Mascot size={90} mood="cheer" className="absolute -right-2 -bottom-3" />
      </View>
      <Card className="mt-4 flex flex-col items-center py-10" onClick={scan}>
        <View className="flex h-32 w-32 items-center justify-center rounded-3xl bg-brand-50">
          <Icon name="scan-line" size={64} color="#fc2a74" />
        </View>
        <View className="mt-4 text-[17px] font-bold">{busy ? "核销中…" : "点击扫码核销"}</View>
        <View className="mt-1 text-[12px] text-muted">支持用户动态二维码（5 分钟有效）</View>
      </Card>
      <View className="mt-4 flex gap-3">
        <View className="flex flex-1 flex-col items-center rounded-2xl bg-orange-50 py-4 text-orange-600" onClick={() => setManual(true)}>
          <Icon name="keyboard" size={24} color="#ea580c" />
          <Text className="mt-1 text-[14px] font-semibold">手动输入核销码</Text>
        </View>
        <View className="flex flex-1 flex-col items-center rounded-2xl bg-blue-50 py-4 text-blue-600" onClick={() => go(recordsUrl)}>
          <Icon name="clipboard-list" size={24} color="#2563eb" />
          <Text className="mt-1 text-[14px] font-semibold">查看核销记录</Text>
        </View>
      </View>
      <Sheet
        open={manual}
        onClose={() => setManual(false)}
        title="手动输入核销码"
        footer={
          <Button size="lg" className="w-full" loading={busy} disabled={code.length < 4} onClick={() => verify(code)}>
            确认核销
          </Button>
        }
      >
        <TextField value={code} onChange={(v) => setCode(v.toUpperCase().replace(/\s/g, ""))} placeholder="请输入电子票号，如 ET6666888812345678" className="h-12 text-[16px]" focus />
        <View className="mt-2 text-[12px] text-muted">票号位于用户电子票页面底部；演示自提码：ET6666888812345678</View>
      </Sheet>
    </View>
  );
}

interface Rec {
  v: { id: number; code: string; success: boolean; reason: string | null; gate: string | null; createdAt: string };
  t: { title: string; typeName: string; holderName: string } | null;
  op: { nickname: string } | null;
}

export function VerifyRecords({ rows }: { rows: Rec[] }) {
  if (!rows.length) return <Empty title="暂无核销记录" />;
  const ok = rows.filter((r) => r.v.success).length;
  return (
    <View className="px-3 pt-3">
      <Card className="flex py-3 text-center">
        <View className="flex-1">
          <View className="text-[20px] font-bold">{rows.length}</View>
          <View className="text-[12px] text-muted">扫码次数</View>
        </View>
        <View className="flex-1">
          <View className="text-[20px] font-bold text-emerald-600">{ok}</View>
          <View className="text-[12px] text-muted">核销成功</View>
        </View>
        <View className="flex-1">
          <View className="text-[20px] font-bold text-brand-500">{rows.length - ok}</View>
          <View className="text-[12px] text-muted">核销失败</View>
        </View>
      </Card>
      {rows.map(({ v, t, op }) => (
        <Card key={v.id} className="mt-2.5 p-3.5">
          <View className="flex items-center gap-2">
            <Text className="flex-1 truncate font-semibold">{t ? `${t.title} · ${t.typeName}` : v.code}</Text>
            {v.success ? <Badge tone="green">核销成功</Badge> : <Badge>{VERIFY_FAIL_REASONS[(v.reason ?? "invalid") as VerifyFailReason]}</Badge>}
          </View>
          <View className="mt-1 text-[12px] text-muted">
            核销码 {v.code} {t && `· 持有人 ${t.holderName}`}
          </View>
          <View className="text-[12px] text-muted">
            {fmt(v.createdAt, "MM-DD HH:mm:ss")} · {v.gate} · {op?.nickname}
          </View>
        </Card>
      ))}
    </View>
  );
}

/** Guard for workbench pages: returns true when the user owns an approved org of this type */
export async function loadOrg(type: "merchant" | "organizer") {
  const orgs = await api<{ type: string; status: string; name: string; partnerCode: string | null; verified: boolean; kind: string }[]>("/orgs");
  const org = orgs.find((o) => o.type === type && o.status === "approved");
  if (!org) {
    replace(`/package-user/pages/join/index?type=${type}`);
    throw new Error("尚未入驻");
  }
  return org;
}
