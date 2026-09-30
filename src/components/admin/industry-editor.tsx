"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { Plus, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import type { ChainStage, CompanyCert, IndCity, IndCompany, IndProvince } from "@/server/db/schema";
import { COMPANY_TAGS, INDUSTRY_NAMES } from "@/shared/industry";
import { Button, ImagePicker, Switch, confirmDialog, useAction } from "../client";
import { CompanyLogo } from "../industry/visuals";
import { cn } from "../ui";

const input = "h-9 w-full rounded-lg border border-gray-200 px-3 text-sm focus:border-brand-400";

function F({ label, children, wide, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) {
  return (
    <label className={cn("block text-sm", wide && "sm:col-span-2")}>
      <span className="mb-1 block text-gray-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

/** "a / b、c，d" → ["a","b","c","d"] */
const splitList = (v: string) =>
  v
    .split(/[\/、,，;；\n]+/)
    .map((x) => x.trim())
    .filter(Boolean);
const num = (v: string) => (v === "" ? 0 : Number(v));

const CERT_KINDS: { value: CompanyCert["kind"]; label: string }[] = [
  { value: "license", label: "营业执照" },
  { value: "hightech", label: "高新技术企业证书" },
  { value: "iso", label: "ISO 认证" },
  { value: "patent", label: "专利证书" },
  { value: "other", label: "其他" },
];

type Region = IndProvince & { cities: (IndCity & { companies?: number })[] };

/* ───────────────────────── 企业编辑 ───────────────────────── */

type CompanyForm = Omit<IndCompany, "id" | "createdAt" | "views" | "products"> & { products: string };

export function CompanyEditor({ company, regions }: { company: IndCompany | null; regions: Region[] }) {
  const router = useRouter();
  const [f, setF] = useState<CompanyForm>(() =>
    company
      ? { ...company, products: company.products.join(" / ") }
      : {
          name: "",
          logoText: "",
          logoColor: "#1f63ff",
          logo: null,
          provinceId: regions[0]?.id ?? 0,
          cityId: null,
          district: null,
          industry: INDUSTRY_NAMES[0],
          products: "",
          tags: [],
          foundedYear: null,
          employees: 0,
          plantArea: null,
          capacity: null,
          intro: "",
          certificates: [{ name: "营业执照", kind: "license" }],
          contactName: null,
          contactPhone: null,
          website: null,
          recommended: false,
          provinceLeader: false,
          status: "listed",
          sort: 100,
        },
  );
  const set = <K extends keyof CompanyForm>(k: K, v: CompanyForm[K]) => setF((o) => ({ ...o, [k]: v }));
  const cities = regions.find((r) => r.id === f.provinceId)?.cities ?? [];
  const [save, saving] = useAction(
    () =>
      api<IndCompany>(company ? `/admin/industry/companies/${company.id}` : "/admin/industry/companies", {
        method: company ? "PUT" : "POST",
        body: { ...f, products: splitList(f.products) },
      }),
    { success: "已保存", refresh: false },
  );

  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
        <h2 className="mb-4 font-semibold">基本信息</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="企业名称 *">
            <input className={input} value={f.name} onChange={(e) => set("name", e.target.value)} />
          </F>
          <F label="行业类型 *">
            <select className={input} value={f.industry} onChange={(e) => set("industry", e.target.value)}>
              {INDUSTRY_NAMES.map((i) => (
                <option key={i}>{i}</option>
              ))}
            </select>
          </F>
          <F label="所属省份 *">
            <select className={input} value={f.provinceId} onChange={(e) => setF((o) => ({ ...o, provinceId: Number(e.target.value), cityId: null }))}>
              {regions.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </F>
          <F label="所属市区" hint={cities.length ? undefined : "该省份还没有市区，可在「产业地区」中添加"}>
            <select className={input} value={f.cityId ?? ""} onChange={(e) => set("cityId", e.target.value ? Number(e.target.value) : null)}>
              <option value="">不指定</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </F>
          <F label="区县">
            <input className={input} value={f.district ?? ""} onChange={(e) => set("district", e.target.value)} placeholder="如：龙岗区" />
          </F>
          <F label="主营产品" hint="用「/」或「、」分隔，最多 6 个">
            <input className={input} value={f.products} onChange={(e) => set("products", e.target.value)} placeholder="通信设备 / 智能终端" />
          </F>
          <F label="企业标签" wide>
            <div className="flex flex-wrap gap-3 pt-1">
              {COMPANY_TAGS.map((t) => (
                <label key={t} className="flex items-center gap-1.5">
                  <input type="checkbox" checked={f.tags.includes(t)} onChange={(e) => set("tags", e.target.checked ? [...f.tags, t] : f.tags.filter((x) => x !== t))} />
                  {t}
                </label>
              ))}
            </div>
          </F>
          <F label="成立年份">
            <input className={input} type="number" value={f.foundedYear ?? ""} onChange={(e) => set("foundedYear", e.target.value ? Number(e.target.value) : null)} />
          </F>
          <F label="员工人数">
            <input className={input} type="number" value={f.employees} onChange={(e) => set("employees", num(e.target.value))} />
          </F>
          <F label="厂房面积">
            <input className={input} value={f.plantArea ?? ""} onChange={(e) => set("plantArea", e.target.value)} placeholder="如：150 万㎡" />
          </F>
          <F label="年产能">
            <input className={input} value={f.capacity ?? ""} onChange={(e) => set("capacity", e.target.value)} placeholder="如：3 亿台+" />
          </F>
          <F label="企业简介" wide>
            <textarea className={cn(input, "h-28 py-2")} maxLength={1000} value={f.intro} onChange={(e) => set("intro", e.target.value)} />
          </F>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
        <h2 className="mb-4 font-semibold">Logo</h2>
        <div className="flex flex-wrap items-start gap-6">
          <CompanyLogo text={f.logoText || "LOGO"} color={f.logoColor} src={f.logo} size={72} />
          <div className="grid flex-1 gap-4 sm:grid-cols-2">
            <F label="文字 Logo *" hint="未上传图片时显示，如 HUAWEI；空格处换行">
              <input className={input} value={f.logoText} maxLength={16} onChange={(e) => set("logoText", e.target.value)} />
            </F>
            <F label="文字颜色">
              <div className="flex gap-2">
                <input type="color" value={f.logoColor} onChange={(e) => set("logoColor", e.target.value)} className="h-9 w-12 rounded border border-gray-200" />
                <input className={input} value={f.logoColor} onChange={(e) => set("logoColor", e.target.value)} />
              </div>
            </F>
            <div className="text-sm sm:col-span-2">
              <span className="mb-1 block text-gray-600">Logo 图片（可选，优先显示）</span>
              <ImagePicker value={f.logo ? [f.logo] : []} onChange={(v) => set("logo", v[0] ?? null)} />
            </div>
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
        <h2 className="mb-4 font-semibold">资质证书</h2>
        <div className="space-y-2">
          {f.certificates.map((c, i) => (
            <div key={i} className="flex gap-2">
              <input className={input} value={c.name} onChange={(e) => set("certificates", f.certificates.map((x, j) => (j === i ? { ...x, name: e.target.value } : x)))} />
              <select className={cn(input, "w-44")} value={c.kind} onChange={(e) => set("certificates", f.certificates.map((x, j) => (j === i ? { ...x, kind: e.target.value as CompanyCert["kind"] } : x)))}>
                {CERT_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
              <button type="button" aria-label="删除" onClick={() => set("certificates", f.certificates.filter((_, j) => j !== i))} className="px-2 text-gray-400 hover:text-red-500">
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <button type="button" onClick={() => set("certificates", [...f.certificates, { name: "", kind: "other" }])} className="flex items-center gap-1 text-sm text-blue-500">
            <Plus size={15} /> 添加证书
          </button>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
        <h2 className="mb-4 font-semibold">联系方式与展示</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="联系人">
            <input className={input} value={f.contactName ?? ""} onChange={(e) => set("contactName", e.target.value)} />
          </F>
          <F label="联系电话" hint="用户登录后才可查看完整号码；留空则不显示">
            <input className={input} value={f.contactPhone ?? ""} onChange={(e) => set("contactPhone", e.target.value)} placeholder="手机 / 座机 / 400 电话" />
          </F>
          <F label="企业官网">
            <input className={input} value={f.website ?? ""} onChange={(e) => set("website", e.target.value)} placeholder="https://" />
          </F>
          <F label="排序" hint="数字越小越靠前">
            <input className={input} type="number" value={f.sort} onChange={(e) => set("sort", num(e.target.value))} />
          </F>
          <div className="flex flex-wrap items-center gap-6 text-sm sm:col-span-2">
            <span className="flex items-center gap-2">
              首页推荐 <Switch checked={f.recommended} onChange={(v) => set("recommended", v)} />
            </span>
            <span className="flex items-center gap-2">
              省级龙头 <Switch checked={f.provinceLeader} onChange={(v) => set("provinceLeader", v)} />
            </span>
            <span className="flex items-center gap-2">
              在网站展示 <Switch checked={f.status === "listed"} onChange={(v) => set("status", v ? "listed" : "hidden")} />
            </span>
          </div>
        </div>
      </section>

      <div className="flex gap-3">
        <Button
          loading={saving}
          onClick={async () => {
            const r = await save();
            if (r) router.push(company ? "/admin/industry/companies" : `/admin/industry/companies/${r.id}`);
          }}
        >
          保存
        </Button>
        <Button variant="ghost" onClick={() => router.push("/admin/industry/companies")}>
          返回列表
        </Button>
      </div>
    </div>
  );
}

/* ───────────────────────── 省份 / 市区编辑 ───────────────────────── */

type ProvinceForm = Pick<IndProvince, "slogan" | "leadIndustry" | "parkCount" | "companyStat" | "govUrl" | "hot" | "hue" | "sort"> & { industries: string };
type CityForm = Omit<IndCity, "id" | "provinceId" | "industries" | "chain"> & { industries: string; chain: { up: ChainStage; mid: ChainStage; down: ChainStage } };

const EMPTY_CHAIN = { up: { title: "上游", desc: "" }, mid: { title: "中游", desc: "" }, down: { title: "下游", desc: "" } };

function toCityForm(c?: IndCity): CityForm {
  return c
    ? { ...c, industries: c.industries.join(" / "), chain: c.chain ?? EMPTY_CHAIN }
    : { name: "", industries: "", leadIndustry: "", featureIndustry: "", chainPosition: "", scale: "", parkCount: 0, keyProducts: "", chain: EMPTY_CHAIN, coreStat: 0, hue: 220, sort: 100 };
}

export function RegionEditor({ regions, initialId }: { regions: Region[]; initialId?: number }) {
  const [pid, setPid] = useState(initialId ?? regions[0]?.id);
  const p = regions.find((r) => r.id === pid);
  return (
    <div className="grid gap-5 lg:grid-cols-[220px_1fr]">
      <nav className="max-h-[75vh] overflow-y-auto rounded-2xl bg-white p-2 shadow-sm ring-1 ring-gray-100">
        {regions.map((r) => (
          <button key={r.id} type="button" onClick={() => setPid(r.id)} className={cn("flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-sm", r.id === pid ? "bg-brand-500 text-white" : "hover:bg-gray-50")}>
            <span className="truncate">{r.name}</span>
            <span className={cn("text-xs", r.id === pid ? "text-white/80" : "text-muted")}>{r.cities.length} 市区</span>
          </button>
        ))}
      </nav>
      {p && <ProvincePanel key={p.id} province={p} />}
    </div>
  );
}

function ProvincePanel({ province: p }: { province: Region }) {
  const [f, setF] = useState<ProvinceForm>({ ...p, industries: p.industries.join(" / ") });
  const set = <K extends keyof ProvinceForm>(k: K, v: ProvinceForm[K]) => setF((o) => ({ ...o, [k]: v }));
  const [save, saving] = useAction(() => api(`/admin/industry/provinces/${p.id}`, { method: "PUT", body: { ...f, industries: splitList(f.industries) } }), { success: "省份已保存" });
  const [editing, setEditing] = useState<number | "new" | null>(null);
  return (
    <div className="space-y-5">
      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
        <h2 className="mb-4 font-semibold">{p.name}</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <F label="宣传语" wide>
            <input className={input} value={f.slogan} onChange={(e) => set("slogan", e.target.value)} />
          </F>
          <F label="主导产业">
            <input className={input} value={f.leadIndustry} onChange={(e) => set("leadIndustry", e.target.value)} />
          </F>
          <F label="优势产业" hint="用「/」分隔，第一项为默认选中">
            <input className={input} value={f.industries} onChange={(e) => set("industries", e.target.value)} />
          </F>
          <F label="园区数量">
            <input className={input} type="number" value={f.parkCount} onChange={(e) => set("parkCount", num(e.target.value))} />
          </F>
          <F label="重点企业数量（统计口径）">
            <input className={input} type="number" value={f.companyStat} onChange={(e) => set("companyStat", num(e.target.value))} />
          </F>
          <F label="政务官网" wide>
            <input className={input} value={f.govUrl ?? ""} onChange={(e) => set("govUrl", e.target.value)} placeholder="https://" />
          </F>
          <F label="剪影色相（0-359）">
            <input className={input} type="number" min={0} max={359} value={f.hue} onChange={(e) => set("hue", num(e.target.value))} />
          </F>
          <F label="热门排序" hint="热门省份按此数字从小到大显示">
            <input className={input} type="number" value={f.sort} onChange={(e) => set("sort", num(e.target.value))} />
          </F>
          <div className="flex items-center gap-2 text-sm">
            热门省份 <Switch checked={f.hot} onChange={(v) => set("hot", v)} />
          </div>
        </div>
        <Button size="sm" className="mt-4" loading={saving} onClick={() => save()}>
          保存省份
        </Button>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-gray-100">
        <div className="mb-3 flex items-center">
          <h2 className="font-semibold">重点市区</h2>
          <button type="button" onClick={() => setEditing("new")} className="ml-auto flex items-center gap-1 text-sm text-blue-500">
            <Plus size={15} /> 新增市区
          </button>
        </div>
        <div className="divide-y divide-gray-100">
          {p.cities.map((c) => (
            <div key={c.id} className="py-2">
              <div className="flex items-center gap-3 text-sm">
                <span className="font-medium">{c.name}</span>
                <span className="text-xs text-muted">
                  {c.industries.join(" / ")} · 入驻 {c.companies ?? 0} 家
                </span>
                <button type="button" onClick={() => setEditing(editing === c.id ? null : c.id)} className="ml-auto text-xs text-blue-500">
                  {editing === c.id ? "收起" : "编辑"}
                </button>
              </div>
              {editing === c.id && <CityForm provinceId={p.id} city={c} onDone={() => setEditing(null)} />}
            </div>
          ))}
          {p.cities.length === 0 && editing !== "new" && <p className="py-4 text-sm text-muted">还没有市区</p>}
        </div>
        {editing === "new" && <CityForm provinceId={p.id} onDone={() => setEditing(null)} />}
      </section>
    </div>
  );
}

function CityForm({ provinceId, city, onDone }: { provinceId: number; city?: IndCity & { companies?: number }; onDone: () => void }) {
  const [f, setF] = useState<CityForm>(() => toCityForm(city));
  const set = <K extends keyof CityForm>(k: K, v: CityForm[K]) => setF((o) => ({ ...o, [k]: v }));
  const stage = (k: "up" | "mid" | "down", v: string) => setF((o) => ({ ...o, chain: { ...o.chain, [k]: { ...o.chain[k], desc: v } } }));
  const body = () => ({ ...f, provinceId, industries: splitList(f.industries), chain: f.chain.up.desc || f.chain.mid.desc || f.chain.down.desc ? f.chain : null });
  const [save, saving] = useAction(() => api(city ? `/admin/industry/cities/${city.id}` : "/admin/industry/cities", { method: city ? "PUT" : "POST", body: body() }), { success: "市区已保存" });
  const [del, deleting] = useAction(() => api(`/admin/industry/cities/${city!.id}`, { method: "DELETE" }), { success: "已删除" });
  return (
    <div className="mt-3 grid gap-3 rounded-xl bg-gray-50 p-4 sm:grid-cols-3">
      <F label="名称 *">
        <input className={input} value={f.name} onChange={(e) => set("name", e.target.value)} />
      </F>
      <F label="主导产业 *" hint="决定默认产业链模板">
        <input className={input} value={f.leadIndustry} onChange={(e) => set("leadIndustry", e.target.value)} />
      </F>
      <F label="特色产业">
        <input className={input} value={f.featureIndustry} onChange={(e) => set("featureIndustry", e.target.value)} />
      </F>
      <F label="列表标签" hint="用「/」分隔">
        <input className={input} value={f.industries} onChange={(e) => set("industries", e.target.value)} />
      </F>
      <F label="产业链位置">
        <input className={input} value={f.chainPosition} onChange={(e) => set("chainPosition", e.target.value)} placeholder="中游（制造 / 封装）" />
      </F>
      <F label="产业规模">
        <input className={input} value={f.scale} onChange={(e) => set("scale", e.target.value)} placeholder="2.8 万亿" />
      </F>
      <F label="园区数量">
        <input className={input} type="number" value={f.parkCount} onChange={(e) => set("parkCount", num(e.target.value))} />
      </F>
      <F label="核心企业数（统计口径）">
        <input className={input} type="number" value={f.coreStat} onChange={(e) => set("coreStat", num(e.target.value))} />
      </F>
      <F label="排序">
        <input className={input} type="number" value={f.sort} onChange={(e) => set("sort", num(e.target.value))} />
      </F>
      <F label="重点产品" wide>
        <input className={input} value={f.keyProducts} onChange={(e) => set("keyProducts", e.target.value)} />
      </F>
      <F label="剪影色相（0-359）">
        <input className={input} type="number" min={0} max={359} value={f.hue} onChange={(e) => set("hue", num(e.target.value))} />
      </F>
      {(["up", "mid", "down"] as const).map((k) => (
        <F key={k} label={`产业链 · ${f.chain[k].title}`}>
          <input className={input} value={f.chain[k].desc} onChange={(e) => stage(k, e.target.value)} placeholder="核心材料 / 芯片设计" />
        </F>
      ))}
      <div className="flex gap-2 sm:col-span-3">
        <Button size="sm" loading={saving} onClick={async () => (await save()) !== undefined && onDone()}>
          保存
        </Button>
        <Button size="sm" variant="ghost" onClick={onDone}>
          取消
        </Button>
        {city && (
          <Button
            size="sm"
            variant="danger"
            className="ml-auto"
            loading={deleting}
            onClick={async () => (await confirmDialog(`删除「${city.name}」？收藏与浏览记录会一并清除。`, { danger: true })) && (await del()) !== undefined && onDone()}
          >
            删除
          </Button>
        )}
      </div>
    </div>
  );
}
