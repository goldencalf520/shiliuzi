"use client";

import Link from "next/link";
import { useEffect } from "react";
import { House, RotateCw } from "lucide-react";
import { Mascot } from "@/components/mascot";
import { btnClass, cn } from "@/components/ui";

/** 活动列表（加载失败） */
export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-white px-10 text-center">
      <div className="relative">
        <Mascot size={150} mood="sad" />
        <span className="absolute -top-2 right-0 rounded-full bg-gray-100 px-2 py-1 text-lg">📶✕</span>
      </div>
      <p className="mt-6 text-[20px] font-bold">网络开小差了，内容加载失败</p>
      <p className="mt-2 text-sm leading-relaxed text-muted">
        请检查网络连接后重试
        <br />
        或稍后再试
      </p>
      <button onClick={reset} className={cn(btnClass("primary", "lg"), "mt-8 w-full max-w-[280px]")}>
        <RotateCw size={18} /> 重新加载
      </button>
      <Link href="/" className={cn(btnClass("ghost", "lg"), "mt-3 w-full max-w-[280px]")}>
        <House size={18} /> 返回首页
      </Link>
      {error.digest && <p className="mt-6 text-[11px] text-gray-300">错误编号 {error.digest}</p>}
    </div>
  );
}
