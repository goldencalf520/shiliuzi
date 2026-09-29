"use client";

import { useCallback, useEffect, useState } from "react";
import { Loader2, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { useRouter } from "next/navigation";

/** Dynamic, signed QR: fetched from the server and refreshed before it expires (5 min). */
export function TicketQr({ code }: { code: string }) {
  const router = useRouter();
  const [qr, setQr] = useState<{ svg: string; expiresAt: number } | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await api<{ svg: string; expiresAt: number }>(`/tickets/${code}/qr`);
      setQr(r);
      setErr(null);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "加载失败");
      router.refresh(); // ticket may have just been verified
    } finally {
      setLoading(false);
    }
  }, [code, router]);
  useEffect(() => {
    load();
  }, [load]);
  useEffect(() => {
    if (!qr) return;
    const t = setTimeout(load, Math.max(5000, qr.expiresAt - Date.now() - 20000));
    return () => clearTimeout(t);
  }, [qr, load]);
  // Poll for verification so the page flips to "已核销" right after the gate scans it
  useEffect(() => {
    const t = setInterval(() => router.refresh(), 8000);
    return () => clearInterval(t);
  }, [router]);
  return (
    <div className="flex flex-col items-center">
      <button onClick={load} className="relative h-[200px] w-[200px] rounded-2xl bg-white p-2.5 ring-1 ring-brand-200" aria-label="刷新二维码">
        {qr ? <div className="h-full w-full [&>svg]:h-full [&>svg]:w-full" dangerouslySetInnerHTML={{ __html: qr.svg }} /> : <div className="skeleton h-full w-full" />}
        {loading && (
          <span className="absolute inset-0 flex items-center justify-center bg-white/60">
            <Loader2 className="animate-spin text-brand-500" />
          </span>
        )}
      </button>
      <button onClick={load} className="mt-2 flex items-center gap-1 text-xs text-muted">
        <RefreshCw size={12} /> {err ?? "二维码每 5 分钟自动刷新，点击可手动刷新"}
      </button>
    </div>
  );
}
