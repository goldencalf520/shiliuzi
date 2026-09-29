"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ClipboardList, Headphones, Keyboard, Loader2, ScanLine, ShieldCheck, XCircle, Camera, Clock3, Hash, Store, UserRound, Ticket } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Sheet, TextInput, toast } from "./client";
import { Mascot } from "./mascot";
import { cn } from "./ui";
import { fmt } from "@/shared/format";

interface Result {
  success: boolean;
  reason?: "used" | "expired" | "invalid" | "forbidden";
  message: string;
  code: string;
  holder?: string;
  verifiedAt: string;
  gate: string;
  ticket?: { title: string; typeName: string; orderId: number; usedAt: string | null; holderName: string };
}

/** 扫码核销：camera scan (jsQR) + manual input; shows the success / failure screens from the prototype. */
export function Scanner({ as, operator, recordsHref }: { as: "merchant" | "organizer"; operator: string; recordsHref: string }) {
  const [result, setResult] = useState<Result | null>(null);
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(false);
  const [manual, setManual] = useState(false);
  const [code, setCode] = useState("");

  const verify = async (text: string) => {
    if (busy) return;
    setBusy(true);
    setCamera(false);
    try {
      const r = await api<Result>("/verify", { body: { text, as } });
      setResult(r);
      setManual(false);
      setCode("");
      if (navigator.vibrate) navigator.vibrate(r.success ? 80 : [60, 60, 60]);
    } catch (e) {
      toast(e instanceof Error ? e.message : "核销失败", "error");
    } finally {
      setBusy(false);
    }
  };

  if (result) return <ResultView r={result} operator={operator} onScan={() => (setResult(null), setCamera(true))} onManual={() => (setResult(null), setManual(true))} recordsHref={recordsHref} />;

  const tone = as === "organizer" ? "from-sky-500 to-blue-600" : "from-brand-500 to-brand-600";
  return (
    <div className="px-4 pt-3 pb-8">
      <div className={cn("relative overflow-hidden rounded-3xl bg-gradient-to-br p-6 text-white", tone)}>
        <p className="text-[22px] font-black">扫码核销</p>
        <p className="mt-1 max-w-[68%] text-sm opacity-90">扫描用户电子票 / 自提码二维码，完成入场或提货核销</p>
        <Mascot size={96} className="absolute -right-2 -bottom-3" mood="cheer" />
      </div>
      {camera ? (
        <CameraView onCode={verify} onClose={() => setCamera(false)} />
      ) : (
        <button onClick={() => setCamera(true)} className="mt-4 flex w-full flex-col items-center rounded-3xl bg-white py-10 shadow-card">
          <span className="relative flex h-32 w-32 items-center justify-center rounded-3xl bg-brand-50">
            <ScanLine size={64} className="text-brand-500" />
          </span>
          <span className="mt-4 text-[17px] font-bold">点击开启摄像头扫码</span>
          <span className="mt-1 text-xs text-muted">支持用户动态二维码（5 分钟有效）</span>
        </button>
      )}
      <div className="mt-4 grid grid-cols-2 gap-3">
        <button onClick={() => setManual(true)} className="flex flex-col items-center rounded-2xl bg-orange-50 py-4 text-orange-600">
          <Keyboard />
          <span className="mt-1 text-[14px] font-semibold">手动输入核销码</span>
        </button>
        <Link href={recordsHref} className="flex flex-col items-center rounded-2xl bg-blue-50 py-4 text-blue-600">
          <ClipboardList />
          <span className="mt-1 text-[14px] font-semibold">查看核销记录</span>
        </Link>
      </div>
      <p className="mt-6 flex items-center justify-center gap-1 text-xs text-muted">
        <ShieldCheck size={13} /> 数据安全保障中 · 每张凭证仅可核销一次
      </p>
      <Sheet open={manual} onClose={() => setManual(false)} title="手动输入核销码">
        <TextInput value={code} onChange={(e) => setCode(e.target.value.toUpperCase().replace(/\s/g, ""))} placeholder="请输入电子票号，如 ET6666888812345678" autoFocus className="h-12 text-[16px] tracking-wider" />
        <p className="mt-2 text-xs text-muted">票号位于用户电子票页面底部；演示自提码：ET6666888812345678</p>
        <Button size="lg" className="mt-4 mb-3 w-full" loading={busy} disabled={code.length < 4} onClick={() => verify(code)}>
          确认核销
        </Button>
      </Sheet>
    </div>
  );
}

function CameraView({ onCode, onClose }: { onCode: (t: string) => void; onClose: () => void }) {
  const video = useRef<HTMLVideoElement>(null);
  const cb = useRef(onCode);
  cb.current = onCode;
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    let stream: MediaStream | null = null;
    let raf = 0;
    let stopped = false;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    (async () => {
      try {
        const { default: jsQR } = await import("jsqr");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } });
        const v = video.current!;
        v.srcObject = stream;
        await v.play();
        const tick = () => {
          if (stopped) return;
          if (v.readyState === v.HAVE_ENOUGH_DATA && ctx) {
            canvas.width = v.videoWidth;
            canvas.height = v.videoHeight;
            ctx.drawImage(v, 0, 0);
            const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
            const hit = jsQR(img.data, img.width, img.height, { inversionAttempts: "dontInvert" });
            if (hit?.data) {
              stopped = true;
              cb.current(hit.data);
              return;
            }
          }
          raf = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setErr("无法打开摄像头，请检查权限（需 HTTPS 访问）或使用手动输入");
      }
    })();
    return () => {
      stopped = true;
      cancelAnimationFrame(raf);
      stream?.getTracks().forEach((t) => t.stop());
    };
  }, []);
  return (
    <div className="relative mt-4 overflow-hidden rounded-3xl bg-black">
      <video ref={video} playsInline muted className="aspect-square w-full object-cover" />
      <div className="pointer-events-none absolute inset-10 rounded-2xl border-2 border-white/80">
        <div className="absolute inset-x-0 top-1/2 h-0.5 animate-pulse bg-brand-400" />
      </div>
      {err && <p className="absolute inset-x-4 top-1/2 -translate-y-1/2 rounded-xl bg-black/70 p-3 text-center text-sm text-white">{err}</p>}
      <button onClick={onClose} className="absolute top-3 right-3 rounded-full bg-black/50 px-3 py-1 text-xs text-white">
        关闭
      </button>
      <p className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-1 text-xs text-white/80">
        <Camera size={13} /> 将二维码放入框内，即可自动扫描
      </p>
    </div>
  );
}

const REASON: Record<string, string> = { used: "已使用", expired: "已过期", invalid: "无效码", forbidden: "无权核销" };

function ResultView({ r, operator, onScan, onManual, recordsHref }: { r: Result; operator: string; onScan: () => void; onManual: () => void; recordsHref: string }) {
  if (r.success) {
    return (
      <div className="px-4 pt-2 pb-8">
        <div className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-card">
          <CheckCircle2 className="text-emerald-500" size={30} />
          <div>
            <p className="font-bold">扫码结果</p>
            <p className="text-xs text-muted">凭证已验证</p>
          </div>
        </div>
        <div className="mt-3 overflow-hidden rounded-3xl bg-white shadow-card">
          <div className="flex items-center gap-4 bg-gradient-to-br from-emerald-400 to-green-500 p-6 text-white">
            <span className="flex h-16 w-16 animate-pop items-center justify-center rounded-full bg-white text-emerald-500">
              <CheckCircle2 size={40} />
            </span>
            <div>
              <p className="text-[28px] font-black">核销成功</p>
              <p className="text-sm opacity-90">本次核销已完成</p>
            </div>
          </div>
          <div className="divide-y divide-line px-5">
            <Row icon={<UserRound size={18} />} k="用户" v={r.holder ?? "—"} />
            <Row icon={<Ticket size={18} />} k="商品或票种" v={r.ticket ? `${r.ticket.title} · ${r.ticket.typeName}` : "—"} />
            <Row icon={<Hash size={18} />} k="核销码" v={r.code} />
            <Row icon={<Clock3 size={18} />} k="核销时间" v={fmt(r.verifiedAt, "YYYY-MM-DD HH:mm:ss")} />
            <Row icon={<Store size={18} />} k="核销门店" v={r.gate} />
            <Row icon={<UserRound size={18} />} k="核销员" v={operator} />
          </div>
        </div>
        <div className="mt-3 flex items-center gap-3 rounded-2xl bg-emerald-50 p-4">
          <div className="flex-1">
            <p className="text-[20px] font-black text-emerald-600">核销成功！</p>
            <p className="text-xs text-emerald-700/80">感谢使用石榴籽核销系统</p>
          </div>
          <Mascot size={64} mood="cheer" />
        </div>
        <Actions onScan={onScan} onManual={onManual} recordsHref={recordsHref} />
      </div>
    );
  }
  return (
    <div className="px-4 pt-2 pb-8">
      <div className="flex flex-col items-center rounded-3xl bg-brand-50 p-6 ring-1 ring-brand-100">
        <XCircle size={72} className="animate-pop fill-brand-500 text-white" />
        <p className="mt-3 text-[26px] font-black text-brand-500">核销失败</p>
        <p className="mt-1 text-center text-sm text-gray-600">{r.message}</p>
        <div className="mt-4 flex gap-2">
          {["used", "expired", "invalid"].map((k) => (
            <span key={k} className={cn("rounded-lg px-3 py-1.5 text-[13px]", r.reason === k || (k === "invalid" && r.reason === "forbidden") ? "bg-brand-500 text-white" : "bg-white text-brand-400")}>
              ⊗ {REASON[k]}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-3 divide-y divide-line rounded-3xl bg-white px-5 shadow-card">
        <Row icon={<Hash size={18} />} k="核销码" v={r.code} />
        <Row icon={<Clock3 size={18} />} k="扫码时间" v={fmt(r.verifiedAt, "YYYY-MM-DD HH:mm:ss")} />
        <Row icon={<Store size={18} />} k="商家门店" v={r.gate} />
        <Row icon={<UserRound size={18} />} k="操作员" v={operator} />
      </div>
      <div className="mt-3 rounded-2xl bg-brand-50/60 p-4 text-[13px] leading-relaxed">
        <p className="mb-1 font-semibold text-brand-500">❗ 失败原因说明</p>
        <p>
          · <b className="text-brand-500">已使用</b>：该核销码已被使用，无法重复核销。
        </p>
        <p>
          · <b className="text-brand-500">已过期</b>：该核销码已超过有效期，无法核销。
        </p>
        <p>
          · <b className="text-brand-500">无效码</b>：该核销码不存在、已退款或不属于本门店/赛事。
        </p>
      </div>
      <Button size="lg" className="mt-4 w-full" onClick={onScan}>
        <ScanLine size={18} /> 重新扫码
      </Button>
      <a href="tel:4008888888" className="mt-3 flex h-12 w-full items-center justify-center gap-1.5 rounded-full border border-brand-400 text-brand-500">
        <Headphones size={18} /> 联系平台
      </a>
      <p className="mt-3 text-center text-xs text-muted">核销有问题？联系平台客服为您处理</p>
    </div>
  );
}

function Row({ icon, k, v }: { icon: React.ReactNode; k: string; v: string }) {
  return (
    <div className="flex items-center gap-3 py-3.5 text-[14px]">
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-50 text-brand-500">{icon}</span>
      <span className="shrink-0 whitespace-nowrap">{k}</span>
      <span className="ml-auto min-w-0 truncate text-right text-gray-700">{v}</span>
    </div>
  );
}

function Actions({ onScan, onManual, recordsHref }: { onScan: () => void; onManual: () => void; recordsHref: string }) {
  return (
    <div className="mt-3 grid grid-cols-3 gap-2">
      <button onClick={onScan} className="flex flex-col items-center rounded-2xl bg-emerald-50 py-4 text-emerald-600">
        <ScanLine />
        <span className="mt-1 text-[13px] font-semibold">继续扫码</span>
      </button>
      <Link href={recordsHref} className="flex flex-col items-center rounded-2xl bg-blue-50 py-4 text-blue-600">
        <ClipboardList />
        <span className="mt-1 text-[13px] font-semibold">查看记录</span>
      </Link>
      <button onClick={onManual} className="flex flex-col items-center rounded-2xl bg-orange-50 py-4 text-orange-600">
        <Keyboard />
        <span className="mt-1 text-[13px] font-semibold">手动输入核销码</span>
      </button>
    </div>
  );
}

export function SpinnerCenter() {
  return (
    <div className="flex justify-center py-10">
      <Loader2 className="animate-spin text-brand-500" />
    </div>
  );
}
