import Link from "next/link";
import { pageOrg } from "@/server/auth";
import { merchantProducts } from "@/server/services/merchant";
import { NavBar } from "@/components/client";
import { Mascot } from "@/components/mascot";
import { Img, Price, btnClass } from "@/components/ui";
import { yuanShort } from "@/shared/format";

export const metadata = { title: "票根福利" };

export default async function PerksPage() {
  const { org } = await pageOrg("merchant", "/merchant/perks");
  const list = await merchantProducts(org.id);
  const on = list.filter((p) => p.stubDiscount > 0);
  const off = list.filter((p) => p.stubDiscount === 0 && p.status === "on");
  return (
    <div className="pb-8">
      <NavBar title="票根福利" tone="brand" />
      <div className="space-y-3 px-3 pt-3">
        <div className="relative overflow-hidden rounded-card bg-brand-gradient p-5 text-white">
          <p className="text-[20px] font-black">用票根拉新客</p>
          <p className="mt-1 max-w-[70%] text-[13px] opacity-90">赛事观众持有电子票（票根）即可在你的店铺享受专属立减。观赛人群 = 精准客流。</p>
          <Mascot size={90} mood="cheer" className="absolute -right-1 -bottom-2" />
        </div>
        <div className="rounded-card bg-white p-4 text-[13px] leading-relaxed text-gray-600 shadow-card">
          <p className="mb-1 font-bold text-ink">设置攻略</p>
          1. 在「商品管理 - 编辑」中填写 <b>票根立减</b> 金额；
          <br />
          2. 用户购买赛事票后自动获得票根，并收到票根福利券；
          <br />
          3. 下单时系统自动识别票根并抵扣，到店自提可用扫码核销完成交付。
        </div>
        <p className="px-1 font-bold">已参与票根福利（{on.length}）</p>
        {on.map((p) => (
          <Link key={p.id} href={`/merchant/products/${p.id}`} className="flex items-center gap-3 rounded-card bg-white p-3 shadow-card">
            <Img src={p.images[0]} className="h-14 w-14 rounded-lg" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">{p.title}</p>
              <p className="text-xs">
                <Price cents={p.price} size="sm" /> <span className="ml-1 rounded bg-brand-50 px-1 text-brand-500">票根立减 ¥{yuanShort(p.stubDiscount)}</span>
              </p>
            </div>
            <span className="text-xs text-muted">编辑 ›</span>
          </Link>
        ))}
        {off.length > 0 && (
          <>
            <p className="px-1 pt-2 font-bold">可加入票根福利（{off.length}）</p>
            {off.map((p) => (
              <div key={p.id} className="flex items-center gap-3 rounded-card bg-white p-3 shadow-card">
                <Img src={p.images[0]} className="h-12 w-12 rounded-lg" />
                <p className="min-w-0 flex-1 truncate text-[14px]">{p.title}</p>
                <Link href={`/merchant/products/${p.id}`} className={btnClass("outline", "xs")}>
                  去设置
                </Link>
              </div>
            ))}
          </>
        )}
      </div>
    </div>
  );
}
