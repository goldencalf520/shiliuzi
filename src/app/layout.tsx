import type { Metadata, Viewport } from "next";
import { DialogHost, NavTracker, Toaster } from "@/components/client";
import "./globals.css";

// Every page reads live data from the database
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "石榴籽 · 全国产业资源对接平台", template: "%s · 石榴籽" },
  description: "石榴籽全国产业资源对接平台：按省份查产业、企业信息展示、供需发布与一键对接；票务平台提供赛事报名、观赛购票、电子票与运动社区。",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#1f63ff",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <Toaster />
        <DialogHost />
        <NavTracker />
      </body>
    </html>
  );
}
