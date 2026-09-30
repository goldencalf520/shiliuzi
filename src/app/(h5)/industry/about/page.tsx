import { ChevronRight } from "lucide-react";
import { getCurrentUser } from "@/server/auth";
import { NavBar } from "@/components/client";
import { CorrectionButton } from "@/components/industry/client";
import { PLATFORM_CONTACT } from "@/shared/industry";

export const metadata = { title: "关于 / 帮助" };

const SECTIONS = [
  {
    title: "平台介绍",
    body: "全国产业资源对接平台，汇聚全国产业数据，连接政府、园区、企业、采购方，促进产业协同与资源高效对接。平台提供按省份与市区查询产业布局、企业信息展示、供需发布与一键对接等服务。",
  },
  {
    title: "使用帮助",
    body: "1. 在首页点击「按省份查产业」，选择省份后可查看优势产业、重点市区与代表企业。\n2. 进入市区页可查看产业链结构，并按行业类型、企业规模、认证类型筛选企业。\n3. 在企业详情页可查看企业简介、资质证书与联系方式，点击「一键对接」提交对接需求。\n4. 在「我要采购」「我要对接」中发布需求或供应信息，平台对接专员会在 1 个工作日内联系您。",
  },
  {
    title: "常见问题",
    body: "Q：发布需求需要付费吗？\nA：平台供需发布与对接服务免费。\n\nQ：为什么查看企业电话需要登录？\nA：为保护企业联系人信息，查看完整电话需登录后操作。\n\nQ：企业如何入驻或更新信息？\nA：请通过「数据纠错」提交，或联系客服，工作人员核实后更新。",
  },
];

export default async function AboutPage() {
  const user = await getCurrentUser();
  const c = PLATFORM_CONTACT;
  return (
    <div className="min-h-dvh bg-page pb-10">
      <NavBar title="关于 / 帮助" capsule={false} />
      <div className="space-y-3 px-3 pt-2">
        {SECTIONS.map((s, i) => (
          <details key={s.title} open={i === 0} className="group rounded-2xl bg-white px-4 shadow-card">
            <summary className="flex h-13 cursor-pointer list-none items-center py-3.5 text-[15px] font-bold [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{s.title}</span>
              <ChevronRight size={17} className="text-gray-400 transition group-open:rotate-90" />
            </summary>
            <p className="pb-4 text-[13px] leading-relaxed whitespace-pre-line text-gray-600">{s.body}</p>
          </details>
        ))}

        <section className="rounded-2xl bg-white px-4 py-3.5 shadow-card">
          <h2 className="mb-1 text-[15px] font-bold">联系我们</h2>
          <div className="flex gap-4 py-2 text-[14px]">
            <span className="w-16 shrink-0 text-gray-500">客服电话</span>
            <a href={`tel:${c.hotline}`} className="font-medium">
              {c.hotline} <span className="text-xs font-normal text-muted">（{c.hours}）</span>
            </a>
          </div>
          <div className="flex gap-4 py-2 text-[14px]">
            <span className="w-16 shrink-0 text-gray-500">客服微信</span>
            <span>{c.wechat}</span>
          </div>
          <div className="flex gap-4 py-2 text-[14px]">
            <span className="w-16 shrink-0 text-gray-500">联系邮箱</span>
            <a href={`mailto:${c.email}`}>{c.email}</a>
          </div>
        </section>

        <section className="flex items-center gap-3 rounded-2xl bg-white px-4 py-3.5 shadow-card">
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-bold">数据纠错</h2>
            <p className="mt-1 text-xs text-muted">发现信息错误？帮助我们提升数据准确性</p>
          </div>
          <CorrectionButton loggedIn={!!user} />
        </section>

        <p className="pt-4 text-center text-xs leading-relaxed text-gray-400">
          {c.icp && (
            <>
              ICP 备案号：{c.icp}
              <br />
            </>
          )}
          版本号 {c.version}
        </p>
      </div>
    </div>
  );
}
