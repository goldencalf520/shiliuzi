"use client";

import Link from "next/link";
import { BarChart3, Download, Share2 } from "lucide-react";
import { toast } from "./client";

export function CertificateActions({ eventId, title }: { eventId: number; title: string }) {
  return (
    <div className="mt-4 grid grid-cols-3 gap-2.5">
      <button onClick={() => window.print()} className="rounded-card bg-brand-gradient p-3 text-left text-white shadow-float">
        <Download size={22} />
        <p className="mt-1 font-bold">保存证书</p>
        <p className="text-[11px] opacity-80">打印 / 存为 PDF</p>
      </button>
      <button
        onClick={async () => {
          try {
            if (navigator.share) await navigator.share({ title, url: location.href });
            else {
              await navigator.clipboard.writeText(`${title} ${location.href}`);
              toast("链接已复制", "success");
            }
          } catch {
            /* cancelled */
          }
        }}
        className="rounded-card bg-gradient-to-br from-violet-500 to-purple-500 p-3 text-left text-white"
      >
        <Share2 size={22} />
        <p className="mt-1 font-bold">分享证书</p>
        <p className="text-[11px] opacity-80">分享给好友</p>
      </button>
      <Link href={`/events/${eventId}`} className="rounded-card bg-gradient-to-br from-cyan-400 to-teal-500 p-3 text-white">
        <BarChart3 size={22} />
        <p className="mt-1 font-bold">查看赛事</p>
        <p className="text-[11px] opacity-80">赛事详情</p>
      </Link>
    </div>
  );
}
