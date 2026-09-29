import Link from "next/link";
import { Suspense } from "react";
import { pageOrg } from "@/server/auth";
import { eventsForResults, resultCandidates } from "@/server/services/organizer";
import { NavBar } from "@/components/client";
import { EventSelect, IssueCertButton } from "@/components/results-client";
import { Badge, Empty } from "@/components/ui";
import { AWARDS, type Award } from "@/shared/constants";
import { maskName } from "@/shared/format";

export const metadata = { title: "成绩录入" };

export default async function ResultsPage({ searchParams }: { searchParams: Promise<{ eventId?: string }> }) {
  const sp = await searchParams;
  const { org } = await pageOrg("organizer", "/organizer/results");
  const events = await eventsForResults(org.id);
  const eventId = Number(sp.eventId) || events.find((e) => e.endAt && e.endAt.getTime() < Date.now())?.id || events[0]?.id;
  const data = eventId ? await resultCandidates(org.id, eventId) : null;
  return (
    <div className="pb-8">
      <NavBar title="成绩录入" tone="blue" />
      <div className="space-y-3 px-3 pt-3">
        <Suspense>
          <EventSelect events={events.map((e) => ({ id: e.id, title: e.title }))} />
        </Suspense>
        {!data || data.candidates.length === 0 ? (
          <Empty title="暂无可录入成绩的参赛人" desc="仅已支付的运动员/亲子报名可录入成绩" />
        ) : (
          <div className="rounded-card bg-white p-4 shadow-card">
            <p className="mb-2 font-bold">参赛人（{data.candidates.length}）</p>
            <div className="divide-y divide-line">
              {data.candidates.map(({ holder, order, tt }) => {
                const cert = data.certificates.find((c) => c.userId === order.userId && c.participantName === holder.name);
                return (
                  <div key={holder.id} className="flex items-center gap-2 py-2.5 text-[14px]">
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">
                        {maskName(holder.name)} {order.teamName && <span className="text-xs font-normal text-muted">· {order.teamName}</span>}
                      </p>
                      <p className="text-xs text-muted">{tt.name}</p>
                    </div>
                    {cert ? <Badge tone="green">{AWARDS[cert.award as Award]} · 已发布</Badge> : <IssueCertButton eventId={eventId!} holderId={holder.id} name={maskName(holder.name)} group={tt.name} />}
                  </div>
                );
              })}
            </div>
          </div>
        )}
        <Link href="/organizer" className="block text-center text-xs text-muted">
          返回工作台
        </Link>
      </div>
    </div>
  );
}
