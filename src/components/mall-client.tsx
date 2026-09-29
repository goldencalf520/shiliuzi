"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Check, ChevronRight, Headphones, MapPin, Package, ShieldCheck, ShoppingCart, Star, Trash2, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Sheet, Stepper, Switch, TextInput, confirmDialog, toast, useAction } from "./client";
import { Img, Price, cn } from "./ui";
import { yuan } from "@/shared/format";

/* ── product detail: spec + buy bar ── */
export function ProductBuy({ product, loggedIn, cartCount }: { product: { id: number; stock: number; sizes: string[]; colors: string[]; delivery: string[] }; loggedIn: boolean; cartCount: number }) {
  const router = useRouter();
  const [size, setSize] = useState(product.sizes[0] ?? "");
  const [color, setColor] = useState(product.colors[0] ?? "");
  const [qty, setQty] = useState(1);
  const [count, setCount] = useState(cartCount);
  const spec = [size, color].filter(Boolean).join(" / ");
  const [add, adding] = useAction(() => api<{ count: number }>("/cart", { body: { productId: product.id, spec, qty } }), { success: "已加入购物车", refresh: false });
  const guard = () => {
    if (!loggedIn) {
      router.push(`/login?next=/mall/products/${product.id}`);
      return false;
    }
    return true;
  };
  return (
    <>
      <div className="rounded-card bg-white p-4 shadow-card">
        <div className="flex items-center justify-between">
          <h3 className="font-bold">选择规格</h3>
          <span className="text-xs text-muted">{spec || "默认"}</span>
        </div>
        {product.sizes.length > 0 && (
          <div className="mt-3 flex items-start gap-3">
            <span className="w-10 pt-1.5 text-[13px] text-muted">尺码</span>
            <div className="flex flex-wrap gap-2">
              {product.sizes.map((s) => (
                <button key={s} onClick={() => setSize(s)} className={cn("h-8 min-w-12 rounded-lg border px-3 text-[13px]", size === s ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")}>
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}
        {product.colors.length > 0 && (
          <div className="mt-3 flex items-start gap-3">
            <span className="w-10 pt-1.5 text-[13px] text-muted">颜色</span>
            <div className="flex flex-wrap gap-2">
              {product.colors.map((c) => (
                <button key={c} onClick={() => setColor(c)} className={cn("h-8 min-w-12 rounded-lg border px-3 text-[13px]", color === c ? "border-brand-400 bg-brand-50 text-brand-600" : "border-gray-200")}>
                  {c}
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="mt-3 flex items-center gap-3">
          <span className="w-10 text-[13px] text-muted">数量</span>
          <Stepper value={qty} onChange={setQty} min={1} max={Math.max(1, Math.min(99, product.stock))} />
          <span className="ml-auto text-xs text-muted">库存 {product.stock} 件</span>
        </div>
        <div className="mt-3 flex items-center gap-3 border-t border-line pt-3 text-[13px]">
          <span className="w-10 text-muted">配送</span>
          {product.delivery.includes("pickup") && (
            <span className="flex items-center gap-1">
              <Package size={14} className="text-brand-500" /> 到店自提
            </span>
          )}
          {product.delivery.includes("express") && (
            <span className="flex items-center gap-1">
              <Truck size={14} className="text-brand-500" /> 快递配送
            </span>
          )}
        </div>
      </div>
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 items-center gap-2 border-t border-line bg-white px-3 pt-2">
        <a href="tel:4008888888" className="flex w-11 flex-col items-center text-[11px] text-gray-600">
          <Headphones size={20} /> 客服
        </a>
        <Link href="/cart" className="relative flex w-11 flex-col items-center text-[11px] text-gray-600">
          <ShoppingCart size={20} /> 购物车
          {count > 0 && <span className="absolute -top-1 right-0 min-w-4 rounded-full bg-brand-500 px-1 text-center text-[10px] leading-4 text-white">{count}</span>}
        </Link>
        <Button
          variant="outline"
          className="h-11 flex-1"
          loading={adding}
          disabled={product.stock <= 0}
          onClick={async () => {
            if (!guard()) return;
            const r = await add();
            if (r) setCount(r.count);
          }}
        >
          加入购物车
        </Button>
        <Button
          className="h-11 flex-1"
          disabled={product.stock <= 0}
          onClick={() => guard() && router.push(`/checkout?items=${encodeURIComponent(JSON.stringify([{ productId: product.id, qty, spec }]))}`)}
        >
          {product.stock <= 0 ? "已售罄" : "立即购买"}
        </Button>
      </div>
    </>
  );
}

export function ProductTabs({ detail, image, reviews, rating }: { detail: string; image?: string; reviews: number; rating: number }) {
  const [tab, setTab] = useState<"detail" | "review" | "after">("detail");
  return (
    <div className="rounded-card bg-white shadow-card">
      <div className="grid grid-cols-3 border-b border-line text-center text-[14px]">
        {(
          [
            ["detail", "商品详情"],
            ["review", `用户评价 (${reviews})`],
            ["after", "售后说明"],
          ] as const
        ).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={cn("relative py-3", tab === k ? "font-bold text-brand-500" : "text-gray-600")}>
            {l}
            {tab === k && <span className="absolute bottom-0 left-1/2 h-[3px] w-6 -translate-x-1/2 rounded-full bg-brand-500" />}
          </button>
        ))}
      </div>
      <div className="p-4 text-[14px] leading-relaxed text-gray-700">
        {tab === "detail" && (
          <>
            <p className="whitespace-pre-line">{detail}</p>
            {image && <Img src={image} className="mt-3 w-full rounded-xl" />}
          </>
        )}
        {tab === "review" && (
          <div>
            <p className="flex items-center gap-1 font-semibold">
              <Star size={16} className="fill-amber-400 text-amber-400" /> 综合评分 {(rating / 10).toFixed(1)}
            </p>
            <p className="mt-2 text-muted">共 {reviews} 条评价，好评率 98%。评价功能将在订单完成后开放。</p>
          </div>
        )}
        {tab === "after" && (
          <ul className="list-disc space-y-1.5 pl-5">
            <li>支持 7 天无理由退货（定制类商品除外）</li>
            <li>未发货订单可在订单详情中直接申请全额退款</li>
            <li>自提商品请在 30 天内到店领取，逾期自动退款</li>
            <li>正品保障，假一赔四</li>
          </ul>
        )}
      </div>
    </div>
  );
}

/* ── cart ── */
interface CartRow {
  id: number;
  productId: number;
  title: string;
  image: string | null;
  spec: string;
  price: number;
  qty: number;
  checked: boolean;
  stock: number;
  on: boolean;
  shopId: number;
}

export function CartView({ rows, shops }: { rows: CartRow[]; shops: { id: number; name: string; verified: boolean }[] }) {
  const router = useRouter();
  const [items, setItems] = useState(rows);
  const checked = items.filter((i) => i.checked && i.on);
  const total = checked.reduce((a, i) => a + i.price * i.qty, 0);
  const allChecked = items.length > 0 && items.every((i) => i.checked);
  const patch = async (id: number, body: { qty?: number; checked?: boolean }) => {
    setItems((xs) => xs.map((x) => (x.id === id ? { ...x, ...body } : x)));
    await api(`/cart/${id}`, { method: "PATCH", body }).catch((e) => toast(e.message, "error"));
  };
  return (
    <div className="space-y-3 px-3 pt-2 pb-28">
      {shops.map((shop) => {
        const list = items.filter((i) => i.shopId === shop.id);
        if (!list.length) return null;
        return (
          <div key={shop.id} className="rounded-card bg-white p-4 shadow-card">
            <p className="mb-2 font-semibold">
              🏪 {shop.name} {shop.verified && <span className="rounded bg-brand-50 px-1 text-[10px] text-brand-500">官方</span>}
            </p>
            {list.map((i) => (
              <div key={i.id} className="flex items-center gap-3 py-2.5">
                <button onClick={() => patch(i.id, { checked: !i.checked })} className={cn("flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2", i.checked ? "border-brand-500 bg-brand-500 text-white" : "border-gray-300")}>
                  {i.checked && <Check size={12} strokeWidth={3} />}
                </button>
                <Link href={`/mall/products/${i.productId}`}>
                  <Img src={i.image} className="h-20 w-20 rounded-xl" />
                </Link>
                <div className="min-w-0 flex-1">
                  <p className="line-clamp-2 text-[14px]">{i.title}</p>
                  {i.spec && <span className="mt-1 inline-block rounded bg-gray-100 px-1.5 text-[11px] text-muted">{i.spec}</span>}
                  {!i.on && <p className="text-xs text-red-500">商品已下架</p>}
                  <div className="mt-1.5 flex items-center justify-between">
                    <Price cents={i.price} size="sm" />
                    <Stepper value={i.qty} onChange={(v) => patch(i.id, { qty: v })} min={1} max={Math.max(1, Math.min(99, i.stock))} className="h-7 [&_button]:w-7 [&_input]:w-9" />
                  </div>
                </div>
                <button
                  aria-label="删除"
                  onClick={async () => {
                    if (!(await confirmDialog("确定删除该商品吗？"))) return;
                    await api(`/cart/${i.id}`, { method: "DELETE" });
                    setItems((xs) => xs.filter((x) => x.id !== i.id));
                    router.refresh();
                  }}
                  className="self-start text-gray-300"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        );
      })}
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 items-center gap-3 border-t border-line bg-white px-4 pt-2.5">
        <button
          className="flex items-center gap-1.5 text-[14px]"
          onClick={async () => {
            const v = !allChecked;
            setItems((xs) => xs.map((x) => ({ ...x, checked: v })));
            await api("/cart", { method: "PATCH", body: { checked: v } });
          }}
        >
          <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border-2", allChecked ? "border-brand-500 bg-brand-500 text-white" : "border-gray-300")}>{allChecked && <Check size={12} strokeWidth={3} />}</span>
          全选
        </button>
        <div className="ml-auto text-right">
          <p className="text-[13px]">
            合计：<Price cents={total} />
          </p>
          <p className="text-[10px] text-muted">不含运费 · 票根立减在结算时计算</p>
        </div>
        <Button
          size="lg"
          className="w-28"
          disabled={!checked.length}
          onClick={() => {
            const shopIds = new Set(checked.map((c) => c.shopId));
            if (shopIds.size > 1) return toast("暂不支持跨店铺合并结算，请分店铺下单", "error");
            router.push(`/checkout?items=${encodeURIComponent(JSON.stringify(checked.map((c) => ({ productId: c.productId, qty: c.qty, spec: c.spec, cartItemId: c.id }))))}`);
          }}
        >
          结算({checked.length})
        </Button>
      </div>
    </div>
  );
}

/* ── checkout ── */
interface CheckoutProps {
  lines: { productId: number; title: string; image: string | null; spec: string; price: number; qty: number; stubDiscount: number; cartItemId?: number; delivery: string[] }[];
  shop: { name: string; address: string | null; verified: boolean } | null;
  address: { id: number; name: string; phone: string; region: string; detail: string } | null;
  coupons: { id: number; title: string; amount: number; minSpend: number }[];
  stubs: number;
  points: number;
}

export function CheckoutForm({ lines, shop, address, coupons, stubs, points }: CheckoutProps) {
  const router = useRouter();
  const canPickup = lines.every((l) => l.delivery.includes("pickup"));
  const canExpress = lines.every((l) => l.delivery.includes("express"));
  const [delivery, setDelivery] = useState<"express" | "pickup">(canExpress ? "express" : "pickup");
  const amount = lines.reduce((a, l) => a + l.price * l.qty, 0);
  const stubOff = stubs > 0 ? lines.reduce((a, l) => a + l.stubDiscount * l.qty, 0) : 0;
  const afterStub = amount - stubOff;
  const usable = coupons.filter((c) => c.minSpend <= afterStub);
  const [couponId, setCouponId] = useState<number | null>(() => usable.sort((a, b) => b.amount - a.amount)[0]?.id ?? null);
  const coupon = usable.find((c) => c.id === couponId);
  const couponOff = coupon ? Math.min(coupon.amount, afterStub) : 0;
  const [usePoints, setUsePoints] = useState(false);
  const pointsOff = useMemo(() => (usePoints ? Math.min(points, Math.floor(afterStub * 0.2), Math.max(0, afterStub - couponOff)) : 0), [usePoints, points, afterStub, couponOff]);
  const pay = Math.max(0, amount - stubOff - couponOff - pointsOff);
  const [remark, setRemark] = useState("");
  const [agree, setAgree] = useState(true);
  const [couponOpen, setCouponOpen] = useState(false);
  const [submit, pending] = useAction(
    () =>
      api<{ id: number }>("/orders/mall", {
        body: {
          items: lines.map((l) => ({ productId: l.productId, qty: l.qty, spec: l.spec, cartItemId: l.cartItemId })),
          delivery,
          addressId: delivery === "express" ? address?.id : undefined,
          couponId: couponId ?? undefined,
          usePoints,
          remark,
        },
      }),
    { refresh: false },
  );
  return (
    <div className="space-y-3 px-3 pt-2 pb-28">
      <div className="grid grid-cols-2 gap-2">
        {(
          [
            ["express", "快递配送", canExpress],
            ["pickup", "到店自提", canPickup],
          ] as const
        ).map(([k, l, ok]) => (
          <button key={k} disabled={!ok} onClick={() => setDelivery(k)} className={cn("h-10 rounded-xl border text-[14px]", delivery === k ? "border-brand-400 bg-brand-50 font-semibold text-brand-600" : "border-gray-200 bg-white", !ok && "opacity-40")}>
            {l}
          </button>
        ))}
      </div>
      {delivery === "express" ? (
        <Link href="/me/addresses?next=/cart" className="relative flex items-center gap-3 overflow-hidden rounded-card bg-white p-4 shadow-card">
          <MapPin className="shrink-0 text-brand-500" />
          {address ? (
            <div className="min-w-0 flex-1">
              <p className="font-semibold">
                {address.name} <span className="ml-2 font-normal">{address.phone}</span>
              </p>
              <p className="mt-0.5 text-[13px] text-gray-600">
                {address.region} {address.detail}
              </p>
            </div>
          ) : (
            <p className="flex-1 text-[14px] text-brand-500">请添加收货地址</p>
          )}
          <span className="text-xs text-brand-500">修改</span>
          <ChevronRight size={16} className="text-gray-300" />
          <span className="absolute inset-x-0 bottom-0 h-1 bg-[repeating-linear-gradient(135deg,#fc2a74_0_12px,transparent_12px_18px,#5b8cff_18px_30px,transparent_30px_36px)]" />
        </Link>
      ) : (
        <div className="flex items-start gap-3 rounded-card bg-white p-4 shadow-card">
          <Package className="text-brand-500" />
          <div>
            <p className="font-semibold">自提门店：{shop?.name}</p>
            <p className="text-[13px] text-muted">{shop?.address}</p>
            <p className="mt-1 text-xs text-brand-500">支付后生成自提码，凭码到店核销领取</p>
          </div>
        </div>
      )}

      <div className="rounded-card bg-white p-4 shadow-card">
        <p className="mb-2 font-semibold">
          🏪 {shop?.name} {shop?.verified && <span className="rounded bg-brand-50 px-1 text-[10px] text-brand-500">官方</span>}
        </p>
        {lines.map((l) => (
          <div key={l.productId + l.spec} className="flex gap-3 py-2">
            <Img src={l.image} className="h-20 w-20 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="line-clamp-2 text-[14px]">{l.title}</p>
              {l.spec && <span className="mt-1 inline-block rounded bg-gray-100 px-1.5 text-[11px] text-muted">规格：{l.spec}</span>}
              <div className="mt-1 flex gap-1">
                <span className="rounded bg-brand-50 px-1 text-[10px] text-brand-500">7天无理由退货</span>
                <span className="rounded bg-brand-50 px-1 text-[10px] text-brand-500">正品保障</span>
              </div>
              <div className="mt-1 flex items-center justify-between">
                <Price cents={l.price} size="sm" />
                <span className="text-sm text-muted">×{l.qty}</span>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="divide-y divide-line rounded-card bg-white px-4 shadow-card">
        {stubOff > 0 && (
          <div className="flex items-center py-3.5 text-[14px]">
            🎟 票根立减
            <span className="ml-auto text-brand-500">-¥{yuan(stubOff)}</span>
          </div>
        )}
        <button onClick={() => setCouponOpen(true)} className="flex w-full items-center py-3.5 text-[14px]">
          🎫 优惠券
          <span className="ml-auto text-[13px] text-muted">{coupon ? <span className="text-brand-500">已选 1 张  -¥{yuan(couponOff)}</span> : usable.length ? `${usable.length} 张可用` : "暂无可用"}</span>
          <ChevronRight size={16} className="text-gray-300" />
        </button>
        <div className="flex items-center py-3.5 text-[14px]">
          🪙 积分抵扣
          <span className="ml-auto mr-3 text-xs text-muted">可用 {points} 积分{usePoints && <span className="ml-1 text-brand-500">-¥{yuan(pointsOff)}</span>}</span>
          <Switch checked={usePoints} onChange={setUsePoints} disabled={points <= 0} />
        </div>
        <div className="flex items-center py-3.5 text-[14px]">
          🧾 发票
          <span className="ml-auto text-[13px] text-muted">不开发票</span>
        </div>
        <div className="flex items-center gap-3 py-2.5 text-[14px]">
          📝 订单备注
          <div className="flex-1">
            <TextInput value={remark} onChange={(e) => setRemark(e.target.value)} maxLength={100} placeholder="选填，给商家留言" className="border-0 text-right" />
          </div>
        </div>
      </div>

      <label className="flex items-center gap-2 px-1 text-xs text-muted">
        <input type="checkbox" checked={agree} onChange={(e) => setAgree(e.target.checked)} className="accent-brand-500" />
        我已阅读并同意<span className="text-brand-500">《平台购物须知》《隐私政策》《商品销售服务协议》</span>
      </label>
      <div className="flex items-center gap-2 rounded-card bg-white p-3.5 text-[13px] shadow-card">
        <ShieldCheck className="text-brand-500" size={18} />
        <b className="text-brand-500">安心购</b>
        <span className="text-xs text-muted">正品保障 · 7天无理由退货 · 极速退款</span>
      </div>

      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 items-center gap-3 border-t border-line bg-white px-4 pt-2.5">
        <div className="flex-1 text-right">
          <p className="text-[13px]">
            合计：<Price cents={pay} size="lg" />
          </p>
          <p className="text-[10px] text-muted">共减 ¥{yuan(stubOff + couponOff + pointsOff)}</p>
        </div>
        <Button
          size="lg"
          className="w-32"
          loading={pending}
          disabled={!agree || (delivery === "express" && !address)}
          onClick={async () => {
            const o = await submit();
            if (o) router.replace(`/orders/${o.id}?pay=1`);
          }}
        >
          立即支付
        </Button>
      </div>

      <Sheet open={couponOpen} onClose={() => setCouponOpen(false)} title="选择优惠券">
        <div className="space-y-2 pb-4">
          <button onClick={() => (setCouponId(null), setCouponOpen(false))} className={cn("w-full rounded-xl border p-3 text-left text-sm", couponId === null ? "border-brand-400 bg-brand-50" : "border-gray-200")}>
            不使用优惠券
          </button>
          {coupons.map((c) => {
            const ok = c.minSpend <= afterStub;
            return (
              <button key={c.id} disabled={!ok} onClick={() => (setCouponId(c.id), setCouponOpen(false))} className={cn("flex w-full items-center gap-3 rounded-xl border p-3 text-left", couponId === c.id ? "border-brand-400 bg-brand-50" : "border-gray-200", !ok && "opacity-50")}>
                <span className="w-14 text-center text-xl font-bold text-brand-500">¥{yuan(c.amount, 0)}</span>
                <span className="flex-1">
                  <span className="block font-semibold">{c.title}</span>
                  <span className="text-xs text-muted">满{yuan(c.minSpend, 0)}可用</span>
                </span>
              </button>
            );
          })}
        </div>
      </Sheet>
    </div>
  );
}
