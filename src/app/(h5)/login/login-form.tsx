"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronRight, Smartphone } from "lucide-react";
import { api } from "@/lib/api";
import { Button, toast } from "@/components/client";
import { cn } from "@/components/ui";

const DEMO = [
  { phone: "13900005678", label: "普通用户", desc: "已实名 · 有订单和电子票", color: "bg-brand-50 text-brand-600" },
  { phone: "13800000001", label: "赛事方", desc: "石榴籽体育 · 赛事管理", color: "bg-sky-50 text-sky-700" },
  { phone: "13800000002", label: "商家", desc: "石榴籽优选旗舰店 · 核销", color: "bg-orange-50 text-orange-600" },
  { phone: "13800000000", label: "平台管理员", desc: "PC 后台 · 审核运营", color: "bg-violet-50 text-violet-700" },
];

const INDUSTRY_DEMO = [
  { phone: "13900005678", label: "普通用户", desc: "已有收藏、浏览与对接记录", color: "bg-ind-50 text-ind-600" },
  { phone: "13800000000", label: "平台管理员", desc: "PC 后台 · 处理对接需求", color: "bg-violet-50 text-violet-700" },
];

export function LoginForm({ tone = "ticketing" }: { tone?: "ticketing" | "industry" }) {
  const ind = tone === "industry";
  const demos = ind ? INDUSTRY_DEMO : DEMO;
  const router = useRouter();
  const sp = useSearchParams();
  const next = sp.get("next") || "/";
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [agree, setAgree] = useState(false);
  const [cool, setCool] = useState(0);
  const [loading, setLoading] = useState<string | null>(null);

  useEffect(() => {
    if (cool <= 0) return;
    const t = setTimeout(() => setCool(cool - 1), 1000);
    return () => clearTimeout(t);
  }, [cool]);

  const sendCode = async () => {
    try {
      const r = await api<{ demoCode: string }>("/auth/sms", { body: { phone } });
      setCode(r.demoCode);
      setCool(60);
      toast(`演示环境验证码 ${r.demoCode}，已自动填充`, "success");
    } catch (e) {
      toast(e instanceof Error ? e.message : "发送失败", "error");
    }
  };

  const login = async (p: string, c: string, tag: string) => {
    setLoading(tag);
    try {
      const r = await api<{ user: { role: string } }>("/auth/login", { body: { phone: p, code: c } });
      toast("登录成功", "success");
      const target = next === "/" && r.user.role === "admin" ? "/admin" : next;
      router.replace(target);
      router.refresh();
    } catch (e) {
      toast(e instanceof Error ? e.message : "登录失败", "error");
      setLoading(null);
    }
  };

  return (
    <div className="mt-8">
      <div className="space-y-3 rounded-3xl bg-white p-5 shadow-card">
        <div className="flex h-12 items-center gap-2 rounded-xl bg-gray-50 px-3">
          <Smartphone size={18} className="text-gray-400" />
          <span className="text-[14px] text-gray-500">+86</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 11))} inputMode="numeric" placeholder="请输入手机号" className="min-w-0 flex-1 bg-transparent text-[15px]" />
        </div>
        <div className="flex h-12 items-center gap-2 rounded-xl bg-gray-50 px-3">
          <input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))} inputMode="numeric" placeholder="请输入验证码" className="min-w-0 flex-1 bg-transparent text-[15px]" />
          <button disabled={phone.length !== 11 || cool > 0} onClick={sendCode} className={cn("shrink-0 text-[14px] disabled:text-gray-400", ind ? "text-ind-500" : "text-brand-500")}>
            {cool > 0 ? `${cool}s 后重发` : "获取验证码"}
          </button>
        </div>
        <label className="flex items-start gap-2 text-xs text-muted">
          <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className={cn("mt-0.5", ind ? "accent-ind-500" : "accent-brand-500")} />
          <span>
            我已阅读并同意 <span className={ind ? "text-ind-500" : "text-brand-500"}>《用户服务协议》</span>
            <span className={ind ? "text-ind-500" : "text-brand-500"}>《隐私政策》</span>，未注册手机号将自动注册
          </span>
        </label>
        <Button
          size="lg"
          variant={ind ? "ind" : "primary"}
          className="w-full"
          loading={loading === "form"}
          disabled={phone.length !== 11 || code.length < 4}
          onClick={() => (agree ? login(phone, code, "form") : toast("请先阅读并同意用户协议与隐私政策", "error"))}
        >
          登录 / 注册
        </Button>
      </div>

      <div className="mt-6">
        <p className="mb-2.5 text-center text-xs text-muted">—— 演示账号一键体验（验证码 000000）——</p>
        <div className="grid grid-cols-2 gap-2.5">
          {demos.map((d) => (
            <button key={d.phone} onClick={() => login(d.phone, "000000", d.phone)} className="flex items-center gap-2 rounded-2xl bg-white p-3 text-left shadow-card active:scale-[0.98]">
              <span className="min-w-0 flex-1">
                <span className={cn("inline-block rounded-lg px-2 py-0.5 text-[12px] font-bold", d.color)}>{d.label}</span>
                <span className="mt-1 block text-[11px] leading-snug text-muted">{loading === d.phone ? "登录中…" : d.desc}</span>
              </span>
              <ChevronRight size={14} className="shrink-0 text-gray-300" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
