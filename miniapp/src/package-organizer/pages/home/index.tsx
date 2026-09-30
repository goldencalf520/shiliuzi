import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { Badge, Card, Delta, ErrorView, Icon, Img, Loading, Mascot, cn } from "@/components/ui";
import { ORGANIZER_TABS, WorkbenchBar, loadOrg } from "@/components/workbench";
import type { IconName } from "@/components/icon-data";
import type { EventRow } from "@/lib/types";
import { EVENT_PHASES, type EventPhase } from "@shared/constants";
import { fmt, yuan } from "@shared/format";

interface Dash {
  stats: { regToday: number; regYesterday: number; salesTotal: number; salesToday: number; pendingAudit: number; refunding: number; toVerify: number; verifiedToday: number; results: number; unsettled: number };
  progress: { event: EventRow; phase: EventPhase; step: number } | null;
  todos: { key: string; text: string; level: string; href: string }[];
}

const TODO_URL: Record<string, string> = {
  audit: "/package-organizer/pages/registrations/index?audit=pending",
  refund: "/package-organizer/pages/registrations/index?status=refunding",
  verify: "/package-organizer/pages/verify/index",
  result: "/package-organizer/pages/results/index",
  draft: "/package-organizer/pages/events/index?tab=draft",
};
const STEPS = ["创建", "报名", "分组", "比赛", "成绩"];

export default function OrganizerHome() {
  const { data, loading, error, reload } = usePageData(async () => {
    const org = await loadOrg("organizer");
    return { org, d: await api<Dash>("/organizer/dashboard") };
  });
  if (loading && !data) return <Loading />;
  if (error || !data) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { org, d } = data;
  const st = d.stats;
  return (
    <View className="min-h-screen">
      <View className="relative overflow-hidden bg-sky-gradient px-4 pt-3 pb-24 text-white">
        <View className="text-[24px] font-black">赛事方工作台</View>
        <View className="text-[13px]">石榴籽体育赛事运营平台</View>
        <View className="mt-4 flex items-center gap-3">
          <View className="flex h-14 w-14 items-center justify-center rounded-full bg-white">
            <Mascot size={50} />
          </View>
          <View>
            <View className="text-[18px] font-bold">
              {org.name} {org.verified && "✓"}
            </View>
            <Text className="rounded-full bg-white/25 px-2 py-0.5 text-[12px]">赛事组织方</Text>
          </View>
        </View>
        <Mascot size={110} className="absolute top-8 -right-3" />
      </View>
      <View className="relative z-10 -mt-20 px-3">
        <Card className="flex flex-wrap p-3">
          {(
            [
              { icon: "clipboard-check", c: "#3b82f6", l: "今日报名", v: `${st.regToday}人`, sub: <Delta now={st.regToday} prev={st.regYesterday} /> },
              { icon: "wallet", c: "#f97316", l: "票务销售额", v: `¥${yuan(st.salesTotal, 0)}`, sub: `今日 ¥${yuan(st.salesToday, 0)}` },
              { icon: "shield-alert", c: "#f59e0b", l: "待审核报名", v: `${st.pendingAudit}人`, sub: st.refunding ? `退款 ${st.refunding}` : "无退款" },
              { icon: "scan-line", c: "#8b5cf6", l: "待核销", v: `${st.toVerify}张`, sub: `今日已核 ${st.verifiedToday}` },
              { icon: "chart-column", c: "#10b981", l: "已发布成绩", v: `${st.results}项`, sub: "成绩证书" },
              { icon: "wallet-cards", c: "#0ea5e9", l: "待结算", v: `¥${yuan(st.unsettled, 0)}`, sub: "赛后 7 天结算" },
            ] as { icon: IconName; c: string; l: string; v: string; sub: React.ReactNode }[]
          ).map((x) => (
            <View key={x.l} className="flex w-1/3 gap-1.5 px-1 py-2">
              <Icon name={x.icon} size={18} color={x.c} className="mt-0.5" />
              <View className="min-w-0">
                <View className="text-[11px] text-muted">{x.l}</View>
                <View className="truncate text-[15px] font-bold">{x.v}</View>
                <View className="text-[10px] text-muted">{x.sub}</View>
              </View>
            </View>
          ))}
        </Card>
        <Card className="mt-3 flex flex-wrap py-2">
          {(
            [
              { l: "新建赛事", url: "/package-organizer/pages/event-basic/index", icon: "file-plus-2", bg: "bg-sky-500" },
              { l: "赛事管理", url: "/package-organizer/pages/events/index", icon: "trophy", bg: "bg-orange-400" },
              { l: "报名管理", url: "/package-organizer/pages/registrations/index", icon: "users-round", bg: "bg-emerald-500" },
              { l: "成绩录入", url: "/package-organizer/pages/results/index", icon: "file-badge", bg: "bg-violet-500" },
              { l: "票务核销", url: "/package-organizer/pages/verify/index", icon: "scan-line", bg: "bg-rose-500" },
              { l: "发布通知", url: "/package-organizer/pages/notify/index", icon: "megaphone", bg: "bg-blue-500" },
              { l: "数据中心", url: "/package-organizer/pages/data/index", icon: "chart-column", bg: "bg-amber-500" },
              { l: "赛事审核", url: "/package-organizer/pages/events/index?tab=draft", icon: "flag", bg: "bg-teal-500" },
            ] as { l: string; url: string; icon: IconName; bg: string }[]
          ).map((x) => (
            <View key={x.l} className="flex w-1/4 flex-col items-center gap-1.5 py-2 text-[13px]" onClick={() => go(x.url)}>
              <View className={cn("flex h-11 w-11 items-center justify-center rounded-2xl", x.bg)}>
                <Icon name={x.icon} size={22} color="#fff" />
              </View>
              {x.l}
            </View>
          ))}
        </Card>
        {d.progress && (
          <Card className="mt-3 flex gap-3 p-3.5" onClick={() => go(`/package-organizer/pages/event-edit/index?id=${d.progress!.event.id}`)}>
            <Img src={d.progress.event.cover} className="h-[100px] w-[88px] shrink-0 rounded-xl" />
            <View className="min-w-0 flex-1">
              <View className="flex items-start gap-2">
                <Text className="line-clamp-2 flex-1 text-[15px] font-bold">{d.progress.event.title}</Text>
                <Badge tone="blue">{EVENT_PHASES[d.progress.phase]}</Badge>
              </View>
              <View className="mt-1 text-[12px] text-muted">
                🗓 {fmt(d.progress.event.startAt, "MM.DD")} – {fmt(d.progress.event.endAt, "MM.DD")}
              </View>
              <View className="mt-2 flex">
                {STEPS.map((s, i) => (
                  <View key={s} className="flex flex-1 flex-col items-center">
                    <View className={cn("flex h-5 w-5 items-center justify-center rounded-full text-[10px]", i < d.progress!.step ? "bg-blue-500 text-white" : "bg-gray-200 text-gray-500")}>{i < d.progress!.step - 1 ? "✓" : i + 1}</View>
                    <Text className="mt-1 text-[10px] text-muted">{s}</Text>
                  </View>
                ))}
              </View>
            </View>
          </Card>
        )}
        <Card className="mt-3 p-4">
          <View className="mb-2 font-bold">今日待办</View>
          {d.todos.length === 0 ? (
            <View className="py-4 text-center text-[14px] text-muted">🎉 暂无待办，一切顺利</View>
          ) : (
            d.todos.map((t) => (
              <View key={t.key} className="flex items-center gap-2 py-2.5 text-[14px]" onClick={() => go(TODO_URL[t.key] ?? "/package-organizer/pages/home/index")}>
                <View className="h-2 w-2 rounded-full bg-blue-500" />
                <Text className="flex-1">{t.text}</Text>
                <Badge tone={t.level === "高" ? "brand" : t.level === "中" ? "orange" : "green"}>{t.level}</Badge>
              </View>
            ))
          )}
        </Card>
      </View>
      <WorkbenchBar items={ORGANIZER_TABS} active="home" tone="blue" />
    </View>
  );
}
