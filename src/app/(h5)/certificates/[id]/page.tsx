import { notFound } from "next/navigation";
import { CalendarDays, Hash, ShieldCheck, Users } from "lucide-react";
import { pageUser } from "@/server/auth";
import { getCertificate } from "@/server/services/certificates";
import { NavBar } from "@/components/client";
import { CertificateActions } from "@/components/certificate-actions";
import { Mascot } from "@/components/mascot";
import { AWARDS, type Award } from "@/shared/constants";
import { fmt, maskName } from "@/shared/format";

export const metadata = { title: "成绩证书" };

export default async function CertificatePage({ params }: { params: Promise<{ id: string }> }) {
  const id = Number((await params).id);
  const user = await pageUser(`/certificates/${id}`);
  const row = Number.isInteger(id) ? await getCertificate(id, user.id) : null;
  if (!row) notFound();
  const { cert, event } = row;
  const award = AWARDS[cert.award as Award];
  return (
    <div className="pb-10">
      <NavBar title="成绩证书" />
      <div className="flex justify-center">
        <span className="rounded-b-xl bg-brand-gradient px-6 py-1.5 text-[13px] text-white">官方认证 · 永久保存</span>
      </div>
      <div className="px-4 pt-3">
        <div id="certificate" className="relative overflow-hidden rounded-[22px] bg-[#fff7f9] p-2 shadow-float">
          <div className="rounded-[18px] border-2 border-brand-200 p-1.5">
            <div className="relative rounded-[14px] border border-brand-100 bg-[radial-gradient(circle_at_50%_0%,#ffe3ec,transparent_60%)] px-5 pt-6 pb-6 text-center">
              <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 to-amber-400 text-4xl shadow-inner ring-4 ring-amber-100">🏅</div>
              <p className="mt-4 text-[17px] font-black text-brand-600">◇ {event.title} ◇</p>
              <p className="text-[10px] tracking-widest text-brand-300">LOVE ME SHILIUZI</p>
              <p className="mt-4 text-[52px] leading-none font-black tracking-[0.2em] text-brand-gradient">{award}</p>
              <p className="mt-2 text-amber-400">★ ★ ★</p>
              <p className="mt-3 text-[22px] font-bold">{maskName(cert.participantName)}</p>
              <span className="mt-1 inline-block rounded-full bg-brand-50 px-3 py-0.5 text-[13px] text-brand-500">{cert.groupName}</span>
              <p className="mt-4 text-[14px] leading-relaxed text-gray-600">
                在「{event.title}」中表现优异
                <br />
                荣获 <b className="text-brand-500">{award}</b>
                {cert.score && `（成绩 ${cert.score}）`}
                <br />
                特发此证，以资鼓励。
              </p>
              <dl className="mt-5 space-y-2 text-left text-[13px]">
                <div className="flex items-center gap-2">
                  <CalendarDays size={15} className="text-brand-400" />
                  <dt className="w-16 text-muted">比赛时间</dt>
                  <dd>{fmt(cert.matchDate, "YYYY年MM月DD日")}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Users size={15} className="text-violet-400" />
                  <dt className="w-16 text-muted">参赛组别</dt>
                  <dd>{cert.groupName}</dd>
                </div>
                <div className="flex items-center gap-2">
                  <Hash size={15} className="text-sky-400" />
                  <dt className="w-16 text-muted">证书编号</dt>
                  <dd>{cert.certNo}</dd>
                </div>
              </dl>
              <div className="absolute right-4 bottom-4 flex h-20 w-20 rotate-[-12deg] items-center justify-center rounded-full border-[3px] border-brand-400/80 text-brand-400/90">
                <div className="text-center">
                  <Mascot size={34} />
                  <p className="text-[9px] font-bold">官方认证</p>
                </div>
              </div>
            </div>
          </div>
        </div>
        <p className="mt-3 flex items-center justify-center gap-1 text-xs text-muted">
          <ShieldCheck size={13} /> 本证书由石榴籽官方认证颁发，真实可信，永久保存
        </p>
        <CertificateActions eventId={event.id} title={`${maskName(cert.participantName)} 荣获${event.title}${award}`} />
        <div className="mt-3 flex items-center gap-3 rounded-card bg-brand-50 p-3">
          <Mascot size={44} />
          <div>
            <p className="text-[14px] font-semibold text-brand-600">爱我石榴籽 · Love Me Shiliuzi</p>
            <p className="text-xs text-muted">让运动连接世界，让热爱闪闪发光！</p>
          </div>
        </div>
      </div>
    </div>
  );
}
