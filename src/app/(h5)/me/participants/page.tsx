import Link from "next/link";
import { ChevronRight, RefreshCw, SquarePen } from "lucide-react";
import { pageUser } from "@/server/auth";
import { listParticipants, MAX_PARTICIPANTS } from "@/server/services/users";
import { NavBar, ApiButton } from "@/components/client";
import { AddParticipantButton } from "@/components/me-client";
import { Mascot } from "@/components/mascot";
import { Badge, LinkButton } from "@/components/ui";
import { PARTICIPANT_VERIFY, RELATIONS, type ParticipantVerify, type Relation } from "@/shared/constants";
import { fmt, maskName, maskPhone } from "@/shared/format";

export const metadata = { title: "报名人管理" };

export default async function ParticipantsManagePage({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const { next } = await searchParams;
  const user = await pageUser("/me/participants");
  const list = await listParticipants(user.id);
  return (
    <div className="pb-28">
      <NavBar title="报名人管理" tone="brand" />
      <div className="bg-gradient-to-b from-brand-400 to-page px-3 pt-2 pb-1">
        <div className="relative overflow-hidden rounded-card bg-white p-4 shadow-card">
          <p className="flex items-center gap-2 font-bold">
            账号实名信息 {user.realName ? <Badge tone="green">已实名</Badge> : <Badge tone="gray">未实名</Badge>}
          </p>
          {user.realName ? (
            <dl className="mt-3 space-y-2 text-[13px]">
              <div className="flex gap-4">
                <dt className="w-14 text-muted">实名姓名</dt>
                <dd>{maskName(user.realName)}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-14 text-muted">身份证号</dt>
                <dd>{user.idNoMasked}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-14 text-muted">认证时间</dt>
                <dd>{fmt(user.realNameAt, "YYYY-MM-DD HH:mm")}</dd>
              </div>
            </dl>
          ) : (
            <p className="mt-2 text-[13px] text-muted">完成实名认证后，将自动创建&ldquo;本人&rdquo;报名人。</p>
          )}
          <Mascot size={90} className="absolute top-3 right-3" />
          <div className="mt-3 grid grid-cols-2 border-t border-line pt-3 text-center text-[13px] text-brand-500">
            <Link href="/me/verify" className="flex items-center justify-center gap-1">
              <SquarePen size={14} /> {user.realName ? "查看实名信息" : "去实名认证"}
            </Link>
            <Link href="/me/participants" className="flex items-center justify-center gap-1">
              <RefreshCw size={14} /> 刷新
            </Link>
          </div>
        </div>
      </div>
      <div className="space-y-3 px-3 pt-2">
        {next && (
          <Link href={next} className="flex items-center rounded-card bg-brand-50 p-3.5 text-[14px] text-brand-600">
            ← 返回继续报名 <ChevronRight size={16} className="ml-auto" />
          </Link>
        )}
        {list.map((p) => (
          <div key={p.id} className="rounded-card bg-white p-4 shadow-card">
            <div className="flex items-center gap-2">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-brand-50">{p.gender === "female" ? "👧" : "👦"}</span>
              <span className="text-[17px] font-bold">{maskName(p.name)}</span>
              <Badge tone={p.relation === "self" ? "brand" : p.relation === "family" ? "orange" : "blue"}>{RELATIONS[p.relation as Relation]}</Badge>
              {p.isDefault && <Badge tone="brand">默认</Badge>}
              <Badge tone={p.verifyStatus === "verified" ? "green" : p.verifyStatus === "verifying" ? "orange" : "gray"} className="ml-auto">
                {PARTICIPANT_VERIFY[p.verifyStatus as ParticipantVerify]}
              </Badge>
            </div>
            <dl className="mt-3 space-y-1.5 pl-12 text-[13px]">
              <div className="flex gap-4">
                <dt className="w-16 text-muted">身份证号</dt>
                <dd>{p.idNoMasked}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-16 text-muted">联系手机号</dt>
                <dd>{maskPhone(p.phone)}</dd>
              </div>
              <div className="flex gap-4">
                <dt className="w-16 text-muted">创建时间</dt>
                <dd>{fmt(p.createdAt, "YYYY-MM-DD HH:mm")}</dd>
              </div>
            </dl>
            {p.relation !== "self" && (
              <div className="mt-3 grid grid-cols-2 gap-2 pl-12">
                <ApiButton path={`/participants/${p.id}/default`} variant="outline" size="sm" disabled={p.isDefault || p.verifyStatus !== "verified"} success="已设为默认报名人">
                  设为默认
                </ApiButton>
                <ApiButton path={`/participants/${p.id}`} method="DELETE" variant="ghost" size="sm" confirmText={`确定删除报名人「${p.name}」吗？`} success="已删除">
                  删除
                </ApiButton>
              </div>
            )}
          </div>
        ))}
        <p className="text-center text-xs text-muted">ⓘ 最多可添加 {MAX_PARTICIPANTS} 位报名人</p>
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 w-full max-w-[480px] -translate-x-1/2 bg-white px-4 pt-2.5">
        {user.realName ? (
          <AddParticipantButton className="h-12 w-full text-[16px]">添加报名人</AddParticipantButton>
        ) : (
          <LinkButton href="/me/verify?next=/me/participants" size="lg" className="w-full">
            先完成实名认证
          </LinkButton>
        )}
      </div>
    </div>
  );
}
