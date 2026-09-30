import { Skeleton } from "@/components/ui";

/** 骨架屏（内容加载）— neutral layout shared by both platforms; /ticketing has its own */
export default function Loading() {
  return (
    <div className="min-h-dvh bg-page">
      <div className="flex h-12 items-center gap-3 bg-white px-3">
        <Skeleton className="h-6 w-6 rounded-full" />
        <Skeleton className="mx-auto h-4 w-28" />
        <span className="w-6" />
      </div>
      <div className="space-y-3 px-3 pt-3">
        <Skeleton className="h-36 w-full rounded-2xl" />
        <div className="rounded-2xl bg-white p-3.5">
          <Skeleton className="h-4 w-24" />
          <div className="mt-3 flex gap-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <Skeleton key={i} className="h-8 flex-1" />
            ))}
          </div>
        </div>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="flex items-center gap-3 rounded-2xl bg-white p-3">
            <Skeleton className="h-14 w-14 shrink-0 rounded-xl" />
            <div className="flex-1 space-y-2">
              <Skeleton className="h-4 w-3/5" />
              <Skeleton className="h-3 w-2/5" />
              <Skeleton className="h-3 w-4/5" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
