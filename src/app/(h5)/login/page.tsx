import { Suspense } from "react";
import { Handshake } from "lucide-react";
import { LoginForm } from "./login-form";
import { Mascot } from "@/components/mascot";
import { NavBar } from "@/components/client";
import { isTicketingPath } from "@/shared/industry";

export const metadata = { title: "登录" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  // The login page takes the look of the platform the user will return to
  const tone = isTicketingPath(next || "/") ? "ticketing" : "industry";
  return (
    <div className={tone === "ticketing" ? "min-h-dvh bg-brand-soft" : "min-h-dvh bg-[linear-gradient(180deg,#dce8ff_0%,#f1f5ff_55%,#f6f6f8_100%)]"}>
      <NavBar title="" tone="transparent" capsule={false} className="[&_button]:bg-transparent [&_button]:text-ink" />
      <div className="px-6">
        {tone === "ticketing" ? (
          <div className="flex items-center gap-3">
            <Mascot size={76} mood="wink" />
            <div>
              <h1 className="text-[26px] font-black italic text-brand-gradient">爱我石榴籽</h1>
              <p className="text-[13px] text-muted">让运动连接世界，让热爱闪闪发光</p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-ind-gradient text-white shadow-[0_8px_20px_rgba(31,99,255,0.3)]">
              <Handshake size={34} />
            </span>
            <div>
              <h1 className="text-[22px] font-black text-ind-700">石榴籽产业对接平台</h1>
              <p className="text-[13px] text-muted">产业信息透明化 · 资源对接高效化</p>
            </div>
          </div>
        )}
        <Suspense>
          <LoginForm tone={tone} />
        </Suspense>
      </div>
    </div>
  );
}
