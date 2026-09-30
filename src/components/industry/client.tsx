"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { Check, ChevronDown, ChevronLeft, ChevronRight, Phone, Search, Star, Trash2, XCircle } from "lucide-react";
import { api } from "@/lib/api";
import { Button, Sheet, confirmDialog, goBack, toast, useAction } from "../client";
import { cn } from "../ui";
import { DEMAND_DESC_MAX, PAGE_SIZE } from "@/shared/industry";
import { ProvinceMark } from "./visuals";
import { CompanyCard } from "./cards";
import type { CompanyRow } from "@/server/services/industry";

export function BackButton({ fallback }: { fallback: string }) {
  const router = useRouter();
  return (
    <button type="button" aria-label="返回" onClick={() => goBack(router, fallback)} className="flex h-8 w-8 items-center justify-center">
      <ChevronLeft size={24} />
    </button>
  );
}

/* ───────────────────────── 筛选条 ───────────────────────── */

export type FilterGroup = { key: string; title?: string; options: { value: string; label: string }[] };
export type FilterItem = { label: string; groups: FilterGroup[] };

/** URL 驱动的下拉筛选（行业类型 / 企业规模 / 认证类型 / 更多筛选） */
export function FilterBar({ items, className }: { items: FilterItem[]; className?: string }) {
  const router = useRouter();
  const path = usePathname();
  const sp = useSearchParams();
  const [open, setOpen] = useState<number | null>(null);
  const set = (key: string, value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete("page");
    router.replace(`${path}?${next}`, { scroll: false });
  };
  const current = open === null ? null : items[open];
  return (
    <>
      <div className={cn("grid gap-2", className)} style={{ gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))` }}>
        {items.map((it, i) => {
          const picked = it.groups.map((g) => g.options.find((o) => o.value === sp.get(g.key))?.label).filter(Boolean) as string[];
          const on = picked.length > 0;
          const text = it.groups.length === 1 && on ? picked[0] : on ? `${it.label}·${picked.length}` : it.label;
          return (
            <button
              key={it.label}
              type="button"
              onClick={() => setOpen(i)}
              className={cn(
                "flex h-9 min-w-0 items-center justify-center rounded-lg border px-1 text-[13px]",
                on ? "border-ind-200 bg-ind-50 font-medium text-ind-600" : "border-gray-200 bg-white text-gray-700",
              )}
            >
              <span className="truncate">{text}</span>
              <ChevronDown size={13} className="ml-0.5 shrink-0" />
            </button>
          );
        })}
      </div>
      <Sheet
        open={!!current}
        onClose={() => setOpen(null)}
        title={current?.label}
        footer={
          current && current.groups.length > 1 ? (
            <div className="flex gap-3 pb-1">
              <Button
                variant="ghost"
                className="flex-1"
                onClick={() => {
                  const next = new URLSearchParams(sp.toString());
                  current.groups.forEach((g) => next.delete(g.key));
                  router.replace(`${path}?${next}`, { scroll: false });
                }}
              >
                重置
              </Button>
              <button className="h-10 flex-1 rounded-full bg-ind-500 text-[14px] font-medium text-white" onClick={() => setOpen(null)}>
                完成
              </button>
            </div>
          ) : undefined
        }
      >
        {current?.groups.map((g) => (
          <div key={g.key} className="pb-3">
            {g.title && <p className="mb-2 text-[13px] font-semibold text-gray-500">{g.title}</p>}
            <div className="grid grid-cols-2 gap-2">
              {[{ value: "", label: "不限" }, ...g.options].map((o) => {
                const on = (sp.get(g.key) ?? "") === o.value;
                return (
                  <button
                    key={o.value || "all"}
                    type="button"
                    onClick={() => {
                      set(g.key, o.value);
                      if (current.groups.length === 1) setOpen(null);
                    }}
                    className={cn(
                      "flex h-10 items-center justify-between rounded-lg border px-3 text-left text-[13px]",
                      on ? "border-ind-400 bg-ind-50 font-medium text-ind-600" : "border-gray-200 text-gray-700",
                    )}
                  >
                    <span className="truncate">{o.label}</span>
                    {on && <Check size={15} className="shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </Sheet>
    </>
  );
}

/* ───────────────────────── 企业列表（分页加载） ───────────────────────── */

/** First page is server-rendered; "加载更多" fetches the next pages from /api/v1/industry/companies */
export function CompanyList({
  initial,
  total,
  query,
  variant,
}: {
  initial: CompanyRow[];
  total: number;
  query: Record<string, string | number | undefined>;
  variant: "detail" | "search";
}) {
  const [rows, setRows] = useState(initial);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(false);
  const key = JSON.stringify(query);
  // Filters changed → the server sent a new first page
  useEffect(() => {
    setRows(initial);
    setPage(1);
  }, [key, initial]);
  const more = async () => {
    setLoading(true);
    try {
      const qs = new URLSearchParams(Object.entries({ ...query, page: page + 1, size: PAGE_SIZE }).filter(([, v]) => v != null && String(v) !== "").map(([k, v]) => [k, String(v)]));
      const r = await api<{ rows: CompanyRow[] }>(`/industry/companies?${qs}`);
      setRows((old) => [...old, ...r.rows.filter((x) => !old.some((o) => o.company.id === x.company.id))]);
      setPage(page + 1);
    } catch (e) {
      toast(e instanceof Error ? e.message : "加载失败", "error");
    } finally {
      setLoading(false);
    }
  };
  return (
    <>
      <div className="space-y-2.5">
        {rows.map((row) => (
          <CompanyCard key={row.company.id} row={row} variant={variant} />
        ))}
      </div>
      {rows.length < total ? (
        <button type="button" disabled={loading} onClick={more} className="mt-3 flex h-10 w-full items-center justify-center rounded-xl bg-white text-[14px] text-ind-600 shadow-card disabled:opacity-60">
          {loading ? "加载中…" : `加载更多（还有 ${total - rows.length} 家）`}
        </button>
      ) : (
        total > PAGE_SIZE && <p className="py-4 text-center text-xs text-muted">已显示全部 {total} 家</p>
      )}
    </>
  );
}

/* ───────────────────────── 收藏 ───────────────────────── */

/** Favorite state shared by every control on the page (header star + bottom bar) */
const favState = new Map<string, boolean>();
const favListeners = new Set<() => void>();

function useFavorite(type: "company" | "city", id: number, initial: boolean) {
  const key = `${type}:${id}`;
  if (!favState.has(key)) favState.set(key, initial);
  const on = useSyncExternalStore(
    (l) => {
      favListeners.add(l);
      return () => favListeners.delete(l);
    },
    () => favState.get(key) ?? initial,
    () => initial,
  );
  useEffect(() => {
    favState.set(key, initial);
    favListeners.forEach((l) => l());
  }, [key, initial]);
  const [run, pending] = useAction(() => api<{ favorited: boolean }>("/industry/favorites", { body: { type, id } }), { refresh: false });
  const toggle = async () => {
    const r = await run();
    if (!r) return;
    favState.set(key, r.favorited);
    favListeners.forEach((l) => l());
    toast(r.favorited ? "已收藏" : "已取消收藏", "success");
  };
  return { on, toggle, pending };
}

export function FavoriteStar({ type, id, initial, className }: { type: "company" | "city"; id: number; initial: boolean; className?: string }) {
  const { on, toggle, pending } = useFavorite(type, id, initial);
  return (
    <button type="button" aria-label={on ? "取消收藏" : "收藏"} disabled={pending} onClick={toggle} className={cn("flex h-9 w-9 items-center justify-center", className)}>
      <Star size={24} className={on ? "fill-amber-400 text-amber-400" : "text-gray-400"} />
    </button>
  );
}

export function RemoveFavorite({ type, id }: { type: "company" | "city"; id: number }) {
  const [run, pending] = useAction(() => api("/industry/favorites", { body: { type, id } }), { success: "已取消收藏" });
  return (
    <button
      type="button"
      aria-label="取消收藏"
      disabled={pending}
      onClick={async () => {
        if (await confirmDialog("确定取消收藏吗？")) await run();
      }}
      className="flex h-9 w-9 shrink-0 items-center justify-center text-gray-400"
    >
      <Trash2 size={17} />
    </button>
  );
}

export function ClearHistory() {
  const [run, pending] = useAction(() => api("/industry/history", { method: "DELETE" }), { success: "已清空浏览记录" });
  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        if (await confirmDialog("确定清空全部浏览记录吗？")) await run();
      }}
      className="flex items-center gap-1 text-xs text-muted"
    >
      <Trash2 size={13} /> 清空
    </button>
  );
}

/* ───────────────────────── 企业详情：电话 / 底部操作 ───────────────────────── */

function usePhone(companyId: number) {
  const [phone, setPhone] = useState<string | null>(null);
  const [run, pending] = useAction(() => api<{ phone: string }>(`/industry/companies/${companyId}/phone`), { refresh: false });
  const reveal = async () => {
    if (phone) return phone;
    const r = await run();
    if (r) setPhone(r.phone);
    return r?.phone ?? null;
  };
  return { phone, reveal, pending };
}

export function PhoneCell({ companyId, masked }: { companyId: number; masked: string }) {
  const { phone, reveal, pending } = usePhone(companyId);
  return (
    <div className="flex items-center gap-3 py-2.5">
      <span className="w-20 shrink-0 text-[14px] text-gray-600">联系电话</span>
      {phone ? (
        <a href={`tel:${phone}`} className="flex-1 text-[15px] font-semibold text-ind-600 tabular-nums">
          {phone}
        </a>
      ) : (
        <span className="flex-1 text-[15px] font-semibold tabular-nums">{masked}</span>
      )}
      {!phone && (
        <button type="button" disabled={pending} onClick={reveal} className="h-8 rounded-lg bg-ind-50 px-3.5 text-[13px] font-medium text-ind-600">
          {pending ? "获取中…" : "查看电话"}
        </button>
      )}
    </div>
  );
}

export function CompanyActionBar({ companyId, favorited, hasPhone }: { companyId: number; favorited: boolean; hasPhone: boolean }) {
  const fav = useFavorite("company", companyId, favorited);
  const { reveal, pending } = usePhone(companyId);
  return (
    <>
      <div className="h-[76px]" />
      <div className="safe-bottom fixed bottom-0 left-1/2 z-40 flex w-full max-w-[480px] -translate-x-1/2 items-center gap-2 border-t border-line bg-white px-3 pt-2.5">
        <button
          type="button"
          disabled={fav.pending}
          onClick={fav.toggle}
          className="flex h-11 items-center gap-1.5 px-2 text-[14px]"
        >
          <Star size={20} className={fav.on ? "fill-amber-400 text-amber-400" : "text-gray-700"} />
          {fav.on ? "已收藏" : "收藏"}
        </button>
        {hasPhone && (
          <button
            type="button"
            disabled={pending}
            onClick={async () => {
              const p = await reveal();
              if (p) window.location.href = `tel:${p}`;
            }}
            className="flex h-11 items-center gap-1.5 px-2 text-[14px]"
          >
            <Phone size={19} />
            电话咨询
          </button>
        )}
        <Link href={`/industry/publish?company=${companyId}`} className="flex h-11 flex-1 items-center justify-center rounded-xl bg-ind-500 text-[16px] font-semibold text-white shadow-[0_8px_20px_rgba(31,99,255,0.28)]">
          一键对接
        </Link>
      </div>
    </>
  );
}

export function ExpandText({ text, className }: { text: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const long = text.length > 80;
  return (
    <div className={cn("relative text-[14px] leading-relaxed text-gray-700", className)}>
      <p className={cn(!open && long && "line-clamp-3")}>{text}</p>
      {long && (
        <button type="button" onClick={() => setOpen(!open)} className="mt-1 text-[13px] text-ind-500">
          {open ? "收起" : "展开"}
        </button>
      )}
    </div>
  );
}

/* ───────────────────────── 省份选择 ───────────────────────── */

type ProvinceLite = { code: string; name: string; abbr: string; letter: string; hue: number; industries: string[]; hot: boolean; sort: number };

export function ProvinceIndex({ provinces, current }: { provinces: ProvinceLite[]; current?: string }) {
  const [kw, setKw] = useState("");
  const list = useMemo(() => provinces.filter((p) => !kw.trim() || p.name.includes(kw.trim()) || p.abbr === kw.trim()), [provinces, kw]);
  const letters = [...new Set(provinces.map((p) => p.letter))];
  const groups = letters.map((l) => ({ l, items: list.filter((p) => p.letter === l) })).filter((g) => g.items.length);
  const hot = provinces.filter((p) => p.hot).sort((a, b) => a.sort - b.sort);
  return (
    <div className="relative">
      <div className="px-4 pt-1">
        <label className="flex h-10 items-center gap-2 rounded-full border border-gray-200 bg-gray-50 px-4 text-[14px]">
          <Search size={17} className="text-gray-400" />
          <input value={kw} onChange={(e) => setKw(e.target.value)} placeholder="搜索省份名称" className="min-w-0 flex-1 bg-transparent placeholder:text-gray-400" />
          {kw && (
            <button type="button" onClick={() => setKw("")} aria-label="清除">
              <XCircle size={17} className="text-gray-300" />
            </button>
          )}
        </label>
        {!kw && (
          <>
            <p className="mt-4 mb-2.5 text-[15px] font-bold">热门省份</p>
            <div className="grid grid-cols-6 gap-2">
              {hot.map((p) => (
                <Link key={p.code} href={`/industry/provinces/${p.code}`} className={cn("flex h-9 items-center justify-center rounded-lg text-[14px]", p.code === current ? "bg-ind-100 font-semibold text-ind-600" : "bg-ind-50/70 text-gray-700")}>
                  {p.name.replace(/省|市|壮族自治区|回族自治区|维吾尔自治区|自治区|特别行政区/, "")}
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
      <div className="mt-3 pr-6">
        {groups.map((g) => (
          <section key={g.l} id={`letter-${g.l}`} className="scroll-mt-14">
            <p className="bg-gray-50 px-4 py-1 text-[13px] text-gray-400">{g.l}</p>
            {g.items.map((p) => {
              const on = p.code === current;
              return (
                <Link
                  key={p.code}
                  href={`/industry/provinces/${p.code}`}
                  className={cn("mx-2 flex items-center gap-3.5 rounded-xl border px-3 py-3", on ? "border-ind-200 bg-ind-50" : "border-transparent")}
                >
                  <ProvinceMark abbr={p.abbr} hue={p.hue} size={44} />
                  <div className="min-w-0 flex-1 border-b border-line pb-0.5">
                    <p className={cn("text-[16px] font-bold", on && "text-ind-600")}>{p.name}</p>
                    <p className={cn("mt-0.5 truncate text-[13px]", on ? "text-ind-500" : "text-gray-500")}>{p.industries.slice(0, 3).join(" / ")}</p>
                  </div>
                </Link>
              );
            })}
          </section>
        ))}
        {groups.length === 0 && <p className="py-16 text-center text-sm text-muted">没有找到「{kw}」相关省份</p>}
      </div>
      {!kw && (
        <nav className="fixed top-1/2 z-20 flex -translate-y-1/2 flex-col items-center gap-0.5 text-[11px] font-medium text-gray-500" style={{ right: "max(4px, calc(50vw - 236px))" }}>
          {letters.map((l) => (
            <button key={l} type="button" onClick={() => document.getElementById(`letter-${l}`)?.scrollIntoView({ behavior: "smooth" })} className="px-1.5 py-0.5 hover:text-ind-500">
              {l}
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}

/* ───────────────────────── 搜索框 ───────────────────────── */

export function SearchHeader({ q, autoFocus }: { q: string; autoFocus?: boolean }) {
  const router = useRouter();
  const sp = useSearchParams();
  const [v, setV] = useState(q);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => setV(q), [q]);
  useEffect(() => {
    if (autoFocus) ref.current?.focus();
  }, [autoFocus]);
  const submit = (value: string) => {
    const next = new URLSearchParams(sp.toString());
    if (value.trim()) next.set("q", value.trim());
    else next.delete("q");
    next.delete("focus");
    router.replace(`/industry/search?${next}`);
  };
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submit(v);
      }}
      className="flex items-center gap-3 px-4 py-2"
    >
      <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-full bg-gray-100 px-4">
        <Search size={17} className="shrink-0 text-gray-400" />
        <input ref={ref} value={v} onChange={(e) => setV(e.target.value)} enterKeyHint="search" placeholder="搜索产业 / 企业 / 地区" className="min-w-0 flex-1 bg-transparent text-[15px] placeholder:text-gray-400" />
        {v && (
          <button
            type="button"
            aria-label="清除"
            onClick={() => {
              setV("");
              ref.current?.focus();
            }}
          >
            <XCircle size={18} className="fill-gray-300 text-white" />
          </button>
        )}
      </label>
      <button type="button" onClick={() => goBack(router, "/")} className="shrink-0 text-[15px]">
        取消
      </button>
    </form>
  );
}

export function SearchSuggest({ words }: { words: string[] }) {
  const router = useRouter();
  return (
    <div className="flex flex-wrap gap-2">
      {words.map((w) => (
        <button key={w} type="button" onClick={() => router.replace(`/industry/search?q=${encodeURIComponent(w)}`)} className="h-8 rounded-full bg-gray-100 px-3.5 text-[13px] text-gray-700">
          {w}
        </button>
      ))}
    </div>
  );
}

/* ───────────────────────── 资质证书预览 ───────────────────────── */

export function CertGallery({ items }: { items: { name: string; thumb: ReactNode; large: ReactNode }[] }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <div className="grid grid-cols-4 gap-2.5">
        {items.map((it, i) => (
          <button key={it.name} type="button" onClick={() => setOpen(i)} className="text-center">
            {it.thumb}
            <p className="mt-1.5 truncate text-[12px] text-gray-600">{it.name}</p>
          </button>
        ))}
      </div>
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={open !== null ? items[open].name : ""}>
        {open !== null && (
          <div className="mx-auto max-w-[260px] pb-4">
            {items[open].large}
            <p className="mt-3 text-center text-xs text-muted">证书信息由企业提供，平台已核验。示意图仅供参考。</p>
          </div>
        )}
      </Sheet>
    </>
  );
}

/* ───────────────────────── 供需发布 ───────────────────────── */

export type RegionOption = { id: number; name: string; cities: { id: number; name: string }[] };

type PublishProps = {
  initialKind: "buy" | "supply";
  regions: RegionOption[];
  company?: { id: number; name: string } | null;
  initialRegion?: { provinceId: number; cityId?: number } | null;
  contactName: string;
  phoneMasked: string;
};

const STEPS = ["填写需求", "确认信息", "提交成功"];

export function PublishForm({ initialKind, regions, company, initialRegion, contactName: initialName, phoneMasked }: PublishProps) {
  const [step, setStep] = useState(0);
  const [kind, setKind] = useState<"buy" | "supply">(initialKind);
  const [desc, setDesc] = useState("");
  const [region, setRegion] = useState<{ provinceId: number; cityId?: number } | null>(initialRegion ?? null);
  const [companyName, setCompanyName] = useState(company?.name ?? "");
  const [contactName, setContactName] = useState(initialName);
  const [regionOpen, setRegionOpen] = useState(false);
  const [done, setDone] = useState<{ no: string } | null>(null);
  const [submit, pending] = useAction(
    () =>
      api<{ no: string }>("/industry/demands", {
        body: {
          kind,
          description: desc,
          provinceId: region?.provinceId ?? null,
          cityId: region?.cityId ?? null,
          companyId: company && companyName === company.name ? company.id : null,
          companyName: companyName || null,
          contactName,
        },
      }),
    { refresh: false },
  );

  const regionText = useMemo(() => {
    if (!region) return "";
    const p = regions.find((r) => r.id === region.provinceId);
    const c = p?.cities.find((x) => x.id === region.cityId);
    return [p?.name, c?.name].filter(Boolean).join(" / ");
  }, [region, regions]);

  const next = () => {
    if (desc.trim().length < 5) return toast("请至少填写 5 个字的需求 / 供应描述", "error");
    if (!contactName.trim()) return toast("请填写联系人姓名", "error");
    setStep(1);
  };

  return (
    <div className="px-4 pb-10">
      <ol className="relative mt-2 mb-6 grid grid-cols-3">
        <span className="absolute top-3 right-[16.6%] left-[16.6%] h-px bg-gray-200" />
        <span className="absolute top-3 left-[16.6%] h-px bg-ind-400 transition-all" style={{ width: `${step * 33.3}%` }} />
        {STEPS.map((t, i) => (
          <li key={t} className="relative flex flex-col items-center gap-1.5">
            <span className={cn("flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold", i <= step ? "bg-ind-500 text-white" : "border border-gray-300 bg-white text-gray-400")}>
              {i < step ? <Check size={14} /> : i + 1}
            </span>
            <span className={cn("text-[13px]", i === step ? "font-semibold text-ind-600" : "text-gray-500")}>{t}</span>
          </li>
        ))}
      </ol>

      {step === 0 && (
        <div>
          <p className="mb-2.5 text-[15px] font-semibold">我是</p>
          {(
            [
              ["buy", "采购方", "（我需要找产品 / 供应商）"],
              ["supply", "产业方", "（我有产品 / 资源 / 产能）"],
            ] as const
          ).map(([v, t, sub]) => (
            <button key={v} type="button" onClick={() => setKind(v)} className="flex w-full items-center gap-2.5 py-2 text-left text-[15px]">
              <span className={cn("flex h-5 w-5 items-center justify-center rounded-full border-2", kind === v ? "border-ind-500" : "border-gray-300")}>
                {kind === v && <span className="h-2.5 w-2.5 rounded-full bg-ind-500" />}
              </span>
              {t}
              <span className="text-gray-500">{sub}</span>
            </button>
          ))}

          <p className="mt-4 mb-2.5 text-[15px] font-semibold">
            需求 / 供应描述 <span className="text-[13px] font-normal text-muted">（{DEMAND_DESC_MAX}字以内）</span>
          </p>
          <div className="relative">
            <textarea
              value={desc}
              maxLength={DEMAND_DESC_MAX}
              onChange={(e) => setDesc(e.target.value)}
              placeholder={kind === "buy" ? "请详细描述您的需求，例如：需要采购什么产品 / 品牌、规格型号、数量、用途等…" : "请详细描述您的产品 / 资源 / 产能，例如：产品名称、规格、月产能、可供区域等…"}
              className="h-32 w-full resize-none rounded-xl border border-gray-200 p-3 text-[14px] leading-relaxed placeholder:text-gray-400 focus:border-ind-400"
            />
            <span className="pointer-events-none absolute right-3 bottom-3 text-xs text-gray-400">
              {desc.length}/{DEMAND_DESC_MAX}
            </span>
          </div>

          <div className="mt-2 divide-y divide-line">
            <button type="button" onClick={() => setRegionOpen(true)} className="flex h-14 w-full items-center gap-2 text-left">
              <span className="shrink-0 text-[15px] font-semibold">
                意向地区 <span className="text-[13px] font-normal text-muted">（可选）</span>
              </span>
              <span className={cn("ml-auto truncate text-[14px]", regionText ? "text-ink" : "text-gray-400")}>{regionText || "请选择地区"}</span>
              <ChevronRight size={17} className="shrink-0 text-gray-400" />
            </button>
            <label className="flex h-14 items-center gap-2">
              <span className="shrink-0 text-[15px] font-semibold">
                意向企业 <span className="text-[13px] font-normal text-muted">（可选）</span>
              </span>
              <input value={companyName} maxLength={60} onChange={(e) => setCompanyName(e.target.value)} placeholder="请输入企业名称" className="min-w-0 flex-1 bg-transparent text-right text-[14px] placeholder:text-gray-400" />
              <ChevronRight size={17} className="shrink-0 text-gray-400" />
            </label>
            <label className="flex h-14 items-center gap-2">
              <span className="shrink-0 text-[15px] font-semibold">联系人姓名</span>
              <input value={contactName} maxLength={20} onChange={(e) => setContactName(e.target.value)} placeholder="请输入联系人姓名" className="min-w-0 flex-1 bg-transparent text-right text-[14px] placeholder:text-gray-400" />
              <ChevronRight size={17} className="shrink-0 text-gray-400" />
            </label>
          </div>

          <button type="button" onClick={next} className="mt-8 h-12 w-full rounded-xl bg-ind-500 text-[16px] font-semibold text-white shadow-[0_8px_20px_rgba(31,99,255,0.25)]">
            下一步
          </button>
        </div>
      )}

      {step === 1 && (
        <div>
          <div className="rounded-2xl bg-white p-4 shadow-card">
            {[
              ["身份", kind === "buy" ? "采购方（找产品 / 供应商）" : "产业方（有产品 / 资源 / 产能）"],
              ["描述", desc],
              ["意向地区", regionText || "不限"],
              ["意向企业", companyName || "不限"],
              ["联系人", contactName],
              ["联系电话", `${phoneMasked}（登录手机号）`],
            ].map(([k, v]) => (
              <div key={k} className="flex gap-3 border-b border-line py-3 last:border-0">
                <span className="w-16 shrink-0 text-[14px] text-gray-500">{k}</span>
                <span className="min-w-0 flex-1 text-[14px] leading-relaxed break-words">{v}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 px-1 text-xs leading-relaxed text-muted">提交后，平台对接专员将在 1 个工作日内通过登录手机号与您联系，为您匹配意向企业与资源。</p>
          <div className="mt-8 flex gap-3">
            <button type="button" onClick={() => setStep(0)} className="h-12 flex-1 rounded-xl border border-gray-200 bg-white text-[16px] font-medium text-gray-700">
              返回修改
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={async () => {
                const r = await submit();
                if (r) {
                  setDone(r);
                  setStep(2);
                }
              }}
              className="h-12 flex-[2] rounded-xl bg-ind-500 text-[16px] font-semibold text-white disabled:opacity-60"
            >
              {pending ? "提交中…" : "确认提交"}
            </button>
          </div>
        </div>
      )}

      {step === 2 && done && (
        <div className="flex flex-col items-center pt-6 text-center">
          <span className="flex h-20 w-20 animate-pop items-center justify-center rounded-full bg-ind-50">
            <span className="flex h-14 w-14 items-center justify-center rounded-full bg-ind-500 text-white">
              <Check size={32} strokeWidth={3} />
            </span>
          </span>
          <p className="mt-5 text-[20px] font-bold">提交成功</p>
          <p className="mt-2 text-[14px] leading-relaxed text-gray-500">
            对接编号 <span className="font-medium text-ink tabular-nums">{done.no}</span>
            <br />
            平台对接专员将在 1 个工作日内与您联系
          </p>
          <div className="mt-8 flex w-full gap-3">
            <Link href="/" className="flex h-12 flex-1 items-center justify-center rounded-xl border border-gray-200 bg-white text-[15px] font-medium">
              返回首页
            </Link>
            <Link href="/industry/me" className="flex h-12 flex-1 items-center justify-center rounded-xl bg-ind-500 text-[15px] font-semibold text-white">
              查看我的发布
            </Link>
          </div>
        </div>
      )}

      <RegionPicker open={regionOpen} onClose={() => setRegionOpen(false)} regions={regions} value={region} onChange={setRegion} />
    </div>
  );
}

function RegionPicker({
  open,
  onClose,
  regions,
  value,
  onChange,
}: {
  open: boolean;
  onClose: () => void;
  regions: RegionOption[];
  value: { provinceId: number; cityId?: number } | null;
  onChange: (v: { provinceId: number; cityId?: number } | null) => void;
}) {
  const [pid, setPid] = useState<number | null>(value?.provinceId ?? null);
  useEffect(() => {
    if (open) setPid(value?.provinceId ?? regions[0]?.id ?? null);
  }, [open, value, regions]);
  const prov = regions.find((r) => r.id === pid);
  return (
    <Sheet open={open} onClose={onClose} title="选择意向地区" className="h-[70dvh]">
      <div className="-mx-5 flex h-full min-h-0">
        <div className="no-scrollbar w-[42%] overflow-y-auto bg-gray-50">
          <button
            type="button"
            onClick={() => {
              onChange(null);
              onClose();
            }}
            className="block w-full px-4 py-3 text-left text-[14px] text-gray-500"
          >
            不限地区
          </button>
          {regions.map((r) => (
            <button key={r.id} type="button" onClick={() => setPid(r.id)} className={cn("block w-full truncate px-4 py-3 text-left text-[14px]", r.id === pid ? "bg-white font-semibold text-ind-600" : "text-gray-700")}>
              {r.name}
            </button>
          ))}
        </div>
        <div className="flex-1 overflow-y-auto px-4">
          {prov && (
            <>
              <button
                type="button"
                onClick={() => {
                  onChange({ provinceId: prov.id });
                  onClose();
                }}
                className={cn("flex w-full items-center justify-between border-b border-line py-3 text-left text-[14px]", value?.provinceId === prov.id && !value.cityId && "text-ind-600")}
              >
                全省（{prov.name}）
                {value?.provinceId === prov.id && !value.cityId && <Check size={16} />}
              </button>
              {prov.cities.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    onChange({ provinceId: prov.id, cityId: c.id });
                    onClose();
                  }}
                  className={cn("flex w-full items-center justify-between border-b border-line py-3 text-left text-[14px]", value?.cityId === c.id && "text-ind-600")}
                >
                  {c.name}
                  {value?.cityId === c.id && <Check size={16} />}
                </button>
              ))}
            </>
          )}
        </div>
      </div>
    </Sheet>
  );
}

/* ───────────────────────── 数据纠错 ───────────────────────── */

export function CorrectionButton({ loggedIn }: { loggedIn: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [name, setName] = useState("");
  const [submit, pending] = useAction(() => api("/industry/demands", { body: { kind: "correction", description: text, contactName: name || "用户" } }), {
    success: "感谢反馈，我们会尽快核实",
    refresh: false,
  });
  return (
    <>
      <button
        type="button"
        onClick={() => (loggedIn ? setOpen(true) : router.push(`/login?next=${encodeURIComponent("/industry/about")}`))}
        className="h-8 shrink-0 rounded-lg border border-ind-400 px-3 text-[13px] font-medium text-ind-500"
      >
        提交纠错
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="数据纠错"
        footer={
          <button
            type="button"
            disabled={pending}
            onClick={async () => {
              if (text.trim().length < 5) return toast("请至少填写 5 个字", "error");
              if (await submit()) {
                setOpen(false);
                setText("");
              }
            }}
            className="mb-1 h-11 w-full rounded-xl bg-ind-500 text-[15px] font-semibold text-white disabled:opacity-60"
          >
            {pending ? "提交中…" : "提交"}
          </button>
        }
      >
        <p className="mb-2 text-[13px] text-muted">请说明哪家企业 / 地区的哪项信息有误，以及正确的信息。</p>
        <div className="relative">
          <textarea
            value={text}
            maxLength={DEMAND_DESC_MAX}
            onChange={(e) => setText(e.target.value)}
            placeholder="例如：XX 公司的成立时间应为 2008 年"
            className="h-28 w-full resize-none rounded-xl border border-gray-200 p-3 text-[14px] placeholder:text-gray-400 focus:border-ind-400"
          />
          <span className="pointer-events-none absolute right-3 bottom-3 text-xs text-gray-400">
            {text.length}/{DEMAND_DESC_MAX}
          </span>
        </div>
        <input value={name} maxLength={20} onChange={(e) => setName(e.target.value)} placeholder="您的称呼（选填）" className="mt-3 h-10 w-full rounded-lg border border-gray-200 px-3 text-[14px] placeholder:text-gray-400 focus:border-ind-400" />
      </Sheet>
    </>
  );
}
