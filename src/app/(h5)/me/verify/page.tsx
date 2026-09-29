import Link from "next/link";
import { CircleCheck, Clock3, IdCard, ScanFace, Store, UserRound } from "lucide-react";
import { pageUser } from "@/server/auth";
import { NavBar } from "@/components/client";
import { RealnameForm } from "@/components/me-client";
import { Mascot } from "@/components/mascot";
import { btnClass, cn } from "@/components/ui";
import { fmt, maskName } from "@/shared/format";

export const metadata = { title: "实名认证" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await pageUser("/me/verify");
  if (!user.realName) {
    return (
      <div className="min-h-dvh bg-brand-soft pb-10">
        <NavBar title="实名认证" tone="transparent" className="[&_button]:bg-transparent [&_button]:text-ink" />
        <div className="space-y-3 px-4">
          <div className="relative overflow-hidden rounded-card bg-white p-5 shadow-card">
            <p className="text-sm text-muted">当前认证状态</p>
            <p className="mt-1 text-[28px] font-black text-brand-500">未认证</p>
            <p className="mt-3 max-w-[62%] text-[13px] leading-relaxed text-gray-600">完成实名认证后可创建本人报名者档案并参与票证报名。</p>
            <Mascot size={110} className="absolute top-4 right-2" />
          </div>
          <RealnameForm next={next} />
        </div>
      </div>
    );
  }
  return (
    <div className="min-h-dvh bg-gradient-to-b from-emerald-50 to-page pb-10">
      <NavBar title="实名认证" tone="transparent" className="[&_button]:bg-transparent [&_button]:text-ink" />
      <div className="space-y-3 px-4">
        <div className="relative overflow-hidden rounded-card bg-gradient-to-br from-emerald-50 to-white p-6 shadow-card ring-1 ring-emerald-100">
          <CircleCheck size={40} className="text-emerald-500" />
          <p className="mt-2 text-[28px] font-black text-emerald-600">已认证</p>
          <p className="text-sm text-muted">当前认证状态</p>
          <Mascot size={110} mood="cheer" className="absolute top-4 right-3" />
        </div>
        <div className="divide-y divide-line rounded-card bg-white px-5 shadow-card">
          {[
            { icon: <UserRound size={18} />, k: "姓名", v: maskName(user.realName) },
            { icon: <IdCard size={18} />, k: "身份证", v: user.idNoMasked },
            { icon: <ScanFace size={18} />, k: "人脸状态", v: user.faceVerified ? <span className="text-emerald-600">已核验 ✓</span> : "未核验" },
            { icon: <Clock3 size={18} />, k: "认证时间", v: fmt(user.realNameAt, "YYYY-MM-DD HH:mm") },
            { icon: <Store size={18} />, k: "认证服务商", v: "演示通道（local）" },
          ].map((r) => (
            <div key={r.k} className="flex items-center gap-3 py-4 text-[15px]">
              <span className="text-gray-400">{r.icon}</span>
              {r.k}
              <span className="ml-auto">{r.v}</span>
            </div>
          ))}
        </div>
        <p className="flex items-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-[13px] text-emerald-700 ring-1 ring-emerald-100">
          <CircleCheck size={16} /> 认证成功后，系统已自动创建&ldquo;本人&rdquo;报名人关系。
        </p>
        <Link href={next || "/me/participants"} className={cn(btnClass("primary", "lg"), "w-full bg-none bg-emerald-500 shadow-none")}>
          {next ? "继续报名" : "返回报名人管理"}
        </Link>
      </div>
    </div>
  );
}
