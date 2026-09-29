import { notFound } from "next/navigation";
import { getEventDetail } from "@/server/services/events";
import { NavBar } from "@/components/client";
import { Img } from "@/components/ui";
import { AgreementReader } from "@/components/booking";
import { DEFAULT_AGREEMENT } from "@/shared/defaults";

export const metadata = { title: "参赛协议" };

const NUM = ["一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

export default async function AgreementPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tt?: string; view?: string }> }) {
  const id = Number((await params).id);
  const { tt, view } = await searchParams;
  const d = Number.isInteger(id) ? await getEventDetail(id) : null;
  if (!d) notFound();
  const ag = d.event.agreement ?? DEFAULT_AGREEMENT;
  return (
    <div className="pb-36">
      <NavBar title="参赛协议" />
      <div className="space-y-3 px-3 pt-2">
        <div className="relative overflow-hidden rounded-card">
          <Img src={d.event.cover} className="aspect-[823/260] w-full" />
          <div className="absolute inset-0 flex flex-col justify-center bg-gradient-to-r from-brand-700/85 to-transparent p-4 text-white">
            <p className="text-[13px] opacity-90">{d.event.title}</p>
            <p className="text-[26px] font-black italic">参赛协议</p>
            {ag.updatedAt && <p className="text-[11px] opacity-80">更新时间：{ag.updatedAt}</p>}
          </div>
        </div>
        <p className="rounded-xl bg-brand-50 px-3 py-2.5 text-[13px] text-brand-600">⚠️ 为保障赛事安全与公平，请您在报名前完整阅读并同意本协议。</p>
        {ag.sections.map((s, i) => (
          <div key={s.title} className="rounded-card bg-white p-4 shadow-card">
            <h3 className="flex items-center gap-2 text-[15px] font-bold">
              <span className="flex h-5 w-5 items-center justify-center rounded bg-brand-500 text-[11px] text-white">{NUM[i] ?? i + 1}</span>
              {s.title}
            </h3>
            <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-gray-600">
              {s.items.map((it) => (
                <li key={it}>{it}</li>
              ))}
            </ol>
          </div>
        ))}
      </div>
      {view !== "1" && <AgreementReader eventId={d.event.id} ticketTypeId={Number(tt)} seconds={d.event.forceReadSeconds} title={ag.title} />}
    </div>
  );
}
