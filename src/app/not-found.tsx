import { Mascot } from "@/components/mascot";
import { LinkButton } from "@/components/ui";

export default function NotFound() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-page px-10 text-center">
      <Mascot size={140} mood="sad" />
      <p className="mt-5 text-[20px] font-bold">页面走丢了</p>
      <p className="mt-1 text-sm text-muted">内容可能已下架或链接有误</p>
      <LinkButton href="/" size="lg" className="mt-8 w-full max-w-[260px]">
        返回首页
      </LinkButton>
    </div>
  );
}
