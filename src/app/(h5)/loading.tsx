import { Mascot } from "@/components/mascot";
import { Skeleton } from "@/components/ui";

/** 骨架屏（内容加载）— shown while a page's server data streams in */
export default function Loading() {
  return (
    <div className="min-h-dvh bg-white px-3 pt-3">
      <div className="flex items-center gap-2">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 flex-1 rounded-full" />
      </div>
      <Skeleton className="mt-3 aspect-[790/312] w-full rounded-2xl" />
      <div className="mt-4 grid grid-cols-5 gap-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex flex-col items-center gap-1.5">
            <Skeleton className="h-11 w-11 rounded-full" />
            <Skeleton className="h-2.5 w-10" />
          </div>
        ))}
      </div>
      <div className="mt-4 grid grid-cols-2 gap-2 rounded-2xl p-2 ring-1 ring-gray-100">
        <Skeleton className="h-28" />
        <div className="space-y-2">
          <Skeleton className="h-13" />
          <Skeleton className="h-13" />
        </div>
      </div>
      <div className="mt-4 flex gap-2 overflow-hidden">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-36 w-28 shrink-0" />
        ))}
      </div>
      <div className="mt-10 flex flex-col items-center">
        <Mascot size={88} />
        <p className="mt-2 font-semibold text-brand-500">内容加载中...</p>
        <p className="text-xs text-muted">精彩内容即将呈现，请稍候～</p>
      </div>
    </div>
  );
}
