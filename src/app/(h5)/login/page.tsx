import { Suspense } from "react";
import { LoginForm } from "./login-form";
import { Mascot } from "@/components/mascot";
import { NavBar } from "@/components/client";

export const metadata = { title: "登录" };

export default function LoginPage() {
  return (
    <div className="min-h-dvh bg-brand-soft">
      <NavBar title="" tone="transparent" capsule={false} className="[&_button]:bg-transparent [&_button]:text-ink" />
      <div className="px-6">
        <div className="flex items-center gap-3">
          <Mascot size={76} mood="wink" />
          <div>
            <h1 className="text-[26px] font-black italic text-brand-gradient">爱我石榴籽</h1>
            <p className="text-[13px] text-muted">让运动连接世界，让热爱闪闪发光</p>
          </div>
        </div>
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </div>
  );
}
