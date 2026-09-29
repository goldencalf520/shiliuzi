import Link from "next/link";
import { CreditCard, FileBadge, Info, Store, UserRound } from "lucide-react";
import { pageUser } from "@/server/auth";
import { myOrgs } from "@/server/services/orgs";
import { NavBar } from "@/components/client";
import { JoinForm } from "@/components/join-form";
import { Mascot } from "@/components/mascot";
import { btnClass, cn } from "@/components/ui";
import { MERCHANT_KINDS, ORG_TYPES, type MerchantKind } from "@/shared/constants";
import { fmt } from "@/shared/format";

export const metadata = { title: "入驻申请" };

export default async function JoinPage({ searchParams }: { searchParams: Promise<{ type?: string; edit?: string }> }) {
  const sp = await searchParams;
  const type = sp.type === "organizer" ? "organizer" : "merchant";
  const user = await pageUser(`/join?type=${type}`);
  const org = (await myOrgs(user.id)).find((o) => o.type === type);
  const label = ORG_TYPES[type];

  if (!org || (org.status === "rejected" && sp.edit === "1")) {
    return (
      <div className="pb-10">
        <NavBar title={`${label}入驻`} />
        <div className="px-3 pt-2">
          <div className="relative overflow-hidden rounded-card bg-gradient-to-r from-brand-500 to-brand-400 p-5 text-white">
            <p className="text-[22px] font-black">{type === "merchant" ? "用票根拉新客，让生意更火爆" : "发布赛事，高效管理报名票务"}</p>
            <p className="mt-1 text-xs opacity-90">{type === "merchant" ? "入驻石榴籽，赛事观众到店核销、票根福利引流" : "报名审核、电子票核销、成绩证书一站式完成"}</p>
            <Mascot size={80} className="absolute -right-2 -bottom-2" />
          </div>
          <div className="mt-2 flex gap-2 text-[13px]">
            <Link href="/join?type=merchant" className={cn("flex-1 rounded-xl py-2 text-center", type === "merchant" ? "bg-brand-500 text-white" : "bg-white")}>
              我是商家
            </Link>
            <Link href="/join?type=organizer" className={cn("flex-1 rounded-xl py-2 text-center", type === "organizer" ? "bg-brand-500 text-white" : "bg-white")}>
              我是赛事方
            </Link>
          </div>
          {org?.rejectReason && <p className="mt-3 rounded-xl bg-red-50 p-3 text-[13px] text-red-500">上次申请被驳回：{org.rejectReason}</p>}
          <JoinForm type={type} initialPhone={user.phone} />
        </div>
      </div>
    );
  }

  const step = org.status === "approved" ? 3 : org.status === "pending" ? 2 : 2;
  return (
    <div className="pb-10">
      <NavBar title={`${label}入驻`} />
      <div className="space-y-3 px-3 pt-2">
        <div className="relative overflow-hidden rounded-card bg-gradient-to-br from-amber-50 to-orange-100/60 p-5 ring-1 ring-amber-200">
          <p className={cn("text-[30px] font-black", org.status === "rejected" ? "text-red-500" : org.status === "approved" ? "text-emerald-600" : "text-amber-700")}>
            {org.status === "pending" ? "审核中" : org.status === "approved" ? "已入驻" : org.status === "rejected" ? "未通过" : "已停用"}
          </p>
          <p className="mt-2 text-[14px] text-gray-700">
            {org.status === "pending" ? (
              <>
                我们正在审核您的入驻申请
                <br />
                预计 <span className="text-brand-500">1-3 个工作日</span>内完成审核
              </>
            ) : org.status === "rejected" ? (
              `驳回原因：${org.rejectReason ?? "资料不完整"}`
            ) : (
              "恭喜！您已完成入驻，可以开始经营了"
            )}
          </p>
          <Mascot size={96} className="absolute top-3 right-3" />
          <div className="mt-5 flex items-start justify-between rounded-xl bg-white/80 p-3 text-center text-[12px]">
            {[
              { t: "提交成功", d: fmt(org.createdAt, "YYYY-MM-DD HH:mm") },
              { t: "审核中", d: "预计 1-3 个工作日" },
              { t: "入驻开通", d: "开通后即可营业" },
            ].map((x, i) => (
              <div key={x.t} className="flex flex-1 flex-col items-center">
                <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs text-white", i + 1 < step || org.status === "approved" ? "bg-blue-500" : i + 1 === step ? "bg-blue-400 ring-4 ring-blue-100" : "bg-gray-300")}>
                  {i + 1 < step || org.status === "approved" ? "✓" : i + 1}
                </span>
                <span className={cn("mt-1.5 font-semibold", i + 1 === step && org.status === "pending" && "text-blue-500")}>{x.t}</span>
                <span className="text-[10px] text-muted">{x.d}</span>
              </div>
            ))}
          </div>
        </div>

        <Block icon={<Store className="text-blue-500" />} title={`${label}类型`} extra={MERCHANT_KINDS[org.kind as MerchantKind]}>
          <KV k="主体名称" v={org.name} />
          <KV k="经营类目" v={org.category} />
          <KV k="经营地址" v={org.address} />
        </Block>
        <Block icon={<FileBadge className="text-blue-500" />} title="资质材料" extra={<span className="text-emerald-600">已上传 {org.licenses.length} 项</span>}>
          <div className="grid grid-cols-4 gap-2">
            {org.licenses.map((l) => (
              <div key={l.name} className="text-center">
                <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-lg bg-gray-50 ring-1 ring-line">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {l.image ? <img src={l.image} alt="" className="h-full w-full object-cover" /> : <FileBadge className="text-gray-300" />}
                </div>
                <p className="mt-1 truncate text-[10px] text-muted">{l.name}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-center text-[11px] text-muted">平台将严格保护您的信息安全，仅用于入驻审核</p>
        </Block>
        {org.bank && (
          <Block icon={<CreditCard className="text-blue-500" />} title="结算账户">
            <KV k="结算方式" v={org.bank.method} />
            <KV k="开户银行" v={org.bank.bank} />
            <KV k="银行账户" v={org.bank.account} />
          </Block>
        )}
        <Block icon={<UserRound className="text-emerald-500" />} title="联系人信息">
          <KV k="联系人" v={org.contactName} />
          <KV k="手机号码" v={`${org.contactPhone.slice(0, 3)} **** ${org.contactPhone.slice(-4)}`} />
        </Block>
        <div className="rounded-card bg-blue-50 p-4 text-[12px] leading-relaxed text-gray-600 ring-1 ring-blue-100">
          <p className="mb-1 flex items-center gap-1 font-semibold text-blue-600">
            <Info size={14} /> 温馨提示
          </p>
          · 审核结果将通过站内消息通知您
          <br />· 审核期间请保持电话畅通，以便我们联系您核实信息
        </div>
        {org.status === "approved" ? (
          <Link href={type === "merchant" ? "/merchant" : "/organizer"} className={cn(btnClass("blue", "lg"), "w-full")}>
            进入{label}工作台
          </Link>
        ) : org.status === "rejected" ? (
          <Link href={`/join?type=${type}&edit=1`} className={cn(btnClass("primary", "lg"), "w-full")}>
            修改资料重新提交
          </Link>
        ) : (
          <a href="tel:4008888888" className={cn(btnClass("blue", "lg"), "w-full")}>
            联系平台客服
          </a>
        )}
      </div>
    </div>
  );
}

function Block({ icon, title, extra, children }: { icon: React.ReactNode; title: string; extra?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="rounded-card bg-white p-4 shadow-card">
      <div className="mb-2 flex items-center gap-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-50">{icon}</span>
        <span className="font-bold">{title}</span>
        <span className="ml-auto text-[14px]">{extra}</span>
      </div>
      <div className="pl-10">{children}</div>
    </div>
  );
}

function KV({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex justify-between gap-4 py-1 text-[13px]">
      <span className="shrink-0 text-muted">{k}</span>
      <span className="text-right">{v}</span>
    </div>
  );
}
