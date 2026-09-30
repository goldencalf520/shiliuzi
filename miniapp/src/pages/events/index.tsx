import { useDidShow } from "@tarojs/taro";
import { Input, Text, View } from "@tarojs/components";
import { useEffect, useState } from "react";
import { toQuery } from "@/lib/qs";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { takeTabQuery } from "@/lib/nav";
import { Empty, Icon, Loading, Sheet, cn } from "@/components/ui";
import { EventPoster, EventRow } from "@/components/biz";
import type { EventCard } from "@/lib/types";
import type { IconName } from "@/components/icon-data";
import { CITIES, SPORTS } from "@shared/constants";

interface FilterDef {
  key: string;
  label: string;
  icon: IconName;
  color: string;
  bg: string;
  options: { value: string; label: string }[];
}

const FILTERS: FilterDef[] = [
  { key: "city", label: "城市", icon: "map-pin", color: "#fc2a74", bg: "bg-brand-50", options: CITIES.map((c) => ({ value: c, label: c.replace("市", "") })) },
  { key: "sport", label: "运动类型", icon: "trophy", color: "#8b5cf6", bg: "bg-violet-50", options: Object.entries(SPORTS).map(([value, label]) => ({ value, label })) },
  { key: "time", label: "时间", icon: "calendar-days", color: "#0ea5e9", bg: "bg-sky-50", options: [{ value: "week", label: "7天内" }, { value: "month", label: "30天内" }, { value: "later", label: "30天后" }] },
  {
    key: "price",
    label: "价格",
    icon: "circle-dollar-sign",
    color: "#14b8a6",
    bg: "bg-teal-50",
    options: [
      { value: "0-50", label: "50元以下" },
      { value: "50-100", label: "50-100元" },
      { value: "100-200", label: "100-200元" },
      { value: "200+", label: "200元以上" },
    ],
  },
  { key: "age", label: "年龄组", icon: "users-round", color: "#f43f5e", bg: "bg-rose-50", options: [{ value: "kids", label: "少儿 ≤12" }, { value: "teen", label: "青少年 13-17" }, { value: "adult", label: "成人 18+" }] },
  {
    key: "phase",
    label: "报名状态",
    icon: "clipboard-check",
    color: "#6366f1",
    bg: "bg-indigo-50",
    options: [
      { value: "open", label: "报名/售票中" },
      { value: "upcoming", label: "即将开始" },
      { value: "soldout", label: "已售罄" },
      { value: "ended", label: "已结束" },
    ],
  },
];

export default function Events() {
  const [f, setF] = useState<Record<string, string>>({});
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<FilterDef | null>(null);

  // Query handed over from other pages (e.g. home quick entries) via go()
  useDidShow(() => {
    const incoming = takeTabQuery("/pages/events/index");
    if (Object.keys(incoming).length) {
      const { focus: _f, ...rest } = incoming;
      void _f;
      setF(rest);
      setQ(rest.q ?? "");
    }
  });

  const qs = toQuery({ ...f, q });
  const { data: list, loading, reload } = usePageData(() => api<EventCard[]>(`/events?${qs}`), { reloadOnShow: false });
  const filterKey = toQuery(f);
  useEffect(() => {
    reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filterKey]);

  const title = f.mode === "watch" ? "观赛购票" : f.mode === "compete" ? "赛事报名" : "";
  return (
    <View className="min-h-screen px-3 pt-2 pb-6">
      {title && (
        <View className="mb-2 flex items-center justify-between px-1">
          <Text className="text-[17px] font-bold">{title}</Text>
          <Text className="text-[12px] text-muted" onClick={() => setF({})}>
            查看全部 ›
          </Text>
        </View>
      )}
      <View className="flex h-10 items-center gap-2 rounded-full bg-white px-4 shadow-card">
        <Icon name="search" size={17} color="#9ca3af" />
        <Input value={q} confirmType="search" placeholder="搜索赛事名称、城市或关键词" className="flex-1 text-[14px]" onInput={(e) => setQ(e.detail.value)} onConfirm={() => reload()} />
        {q && (
          <View
            onClick={() => {
              setQ("");
              setTimeout(() => reload(), 0);
            }}
          >
            <Icon name="x" size={16} color="#9ca3af" />
          </View>
        )}
      </View>

      <View className="mt-3 flex flex-wrap rounded-card bg-white py-3 shadow-card">
        {FILTERS.map((d, i) => {
          const label = d.options.find((o) => o.value === f[d.key])?.label;
          return (
            <View key={d.key} className={cn("flex w-1/3 items-center gap-2 px-3 py-1.5", i % 3 !== 2 && "border-0 border-r border-solid border-line")} onClick={() => setOpen(d)}>
              <View className="min-w-0 flex-1">
                <View className="text-[13px] font-semibold">{d.label}</View>
                <View className={cn("mt-0.5 truncate text-[12px]", label ? "text-brand-500" : "text-muted")}>{label ?? "全部"} ▾</View>
              </View>
              <View className={cn("flex h-8 w-8 shrink-0 items-center justify-center rounded-full", d.bg)}>
                <Icon name={d.icon} size={16} color={d.color} />
              </View>
            </View>
          );
        })}
      </View>

      {loading && !list ? (
        <Loading />
      ) : !list || list.length === 0 ? (
        <Empty title="没有找到相关赛事" desc="换个筛选条件试试吧" />
      ) : (
        <View className="mt-3">
          <View className="mb-2 px-1 text-[12px] text-muted">共 {list.length} 场赛事</View>
          {list.map((e) => (
            <View key={e.id} className="mb-3">
              {e.featured ? <EventPoster e={e} /> : <EventRow e={e} />}
            </View>
          ))}
        </View>
      )}

      <Sheet open={!!open} onClose={() => setOpen(null)} title={open ? `选择${open.label}` : ""}>
        {open && (
          <View className="flex flex-wrap gap-2 pb-6">
            {[{ value: "", label: "全部" }, ...open.options].map((o) => {
              const on = (f[open.key] ?? "") === o.value;
              return (
                <View
                  key={o.value}
                  className={cn("flex h-10 w-[30%] items-center justify-center rounded-xl border border-solid text-[13px]", on ? "border-brand-400 bg-brand-50 font-semibold text-brand-600" : "border-gray-200 text-gray-700")}
                  onClick={() => {
                    const next = { ...f };
                    if (o.value) next[open.key] = o.value;
                    else delete next[open.key];
                    setF(next);
                    setOpen(null);
                  }}
                >
                  {o.label}
                </View>
              );
            })}
          </View>
        )}
      </Sheet>
    </View>
  );
}
