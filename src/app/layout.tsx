import type { Metadata, Viewport } from "next";
import { DialogHost, Toaster } from "@/components/client";
import "./globals.css";

// Every page reads live data from the database
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: { default: "爱我石榴籽 · 赛事票证与运动社区", template: "%s · 爱我石榴籽" },
  description: "石榴籽赛事报名、观赛购票、电子票核销、票根福利商城与运动社区平台。",
  icons: { icon: "/favicon.svg" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover",
  themeColor: "#fc2a74",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        {children}
        <Toaster />
        <DialogHost />
      </body>
    </html>
  );
}
