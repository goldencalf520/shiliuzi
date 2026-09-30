import { useShareAppMessage } from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { useParams, usePageData } from "@/lib/hooks";
import { go } from "@/lib/nav";
import { Button, ErrorView, Icon, Loading, Mascot } from "@/components/ui";
import type { EventRow } from "@/lib/types";
import { AWARDS, type Award } from "@shared/constants";
import { fmt, maskName } from "@shared/format";

interface Data {
  cert: { id: number; certNo: string; participantName: string; groupName: string; award: string; score: string | null; matchDate: string | null };
  event: EventRow;
}

export default function Certificate() {
  const { id } = useParams();
  const { data: d, loading, error, reload } = usePageData(() => api<Data>(`/certificates/${id}`), { reloadOnShow: false });
  useShareAppMessage(() => ({ title: d ? `${maskName(d.cert.participantName)} 荣获${d.event.title}${AWARDS[d.cert.award as Award]}` : "石榴籽成绩证书", path: "/pages/index/index" }));
  if (loading && !d) return <Loading />;
  if (error || !d) return <ErrorView message={error ?? undefined} onRetry={reload} />;
  const { cert, event } = d;
  const award = AWARDS[cert.award as Award];
  return (
    <View className="px-4 pb-10">
      <View className="flex justify-center">
        <Text className="rounded-b-xl bg-brand-gradient px-6 py-1.5 text-[13px] text-white">官方认证 · 永久保存</Text>
      </View>
      <View className="mt-3 rounded-[22px] bg-[#fff7f9] p-2 shadow-float">
        <View className="rounded-[18px] border-2 border-solid border-brand-200 p-1.5">
          <View className="relative rounded-[14px] border border-solid border-brand-100 px-5 pt-6 pb-6 text-center">
            <View className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-amber-200 to-amber-400 text-[36px]">🏅</View>
            <View className="mt-4 text-[17px] font-black text-brand-600">◇ {event.title} ◇</View>
            <View className="text-[10px] tracking-widest text-brand-300">LOVE ME SHILIUZI</View>
            <View className="mt-4 text-[52px] leading-none font-black tracking-widest text-brand-500">{award}</View>
            <View className="mt-2 text-amber-400">★ ★ ★</View>
            <View className="mt-3 text-[22px] font-bold">{maskName(cert.participantName)}</View>
            <Text className="mt-1 inline-block rounded-full bg-brand-50 px-3 py-0.5 text-[13px] text-brand-500">{cert.groupName}</Text>
            <View className="mt-4 text-[14px] leading-relaxed text-gray-600">
              在「{event.title}」中表现优异，荣获 <Text className="font-bold text-brand-500">{award}</Text>
              {cert.score && `（成绩 ${cert.score}）`}，特发此证，以资鼓励。
            </View>
            <View className="mt-5 text-left text-[13px]">
              <View className="py-1">
                <Text className="text-muted">比赛时间　</Text>
                {fmt(cert.matchDate, "YYYY年MM月DD日")}
              </View>
              <View className="py-1">
                <Text className="text-muted">参赛组别　</Text>
                {cert.groupName}
              </View>
              <View className="py-1">
                <Text className="text-muted">证书编号　</Text>
                {cert.certNo}
              </View>
            </View>
            <View className="absolute right-4 bottom-4 flex h-20 w-20 rotate-[-12deg] flex-col items-center justify-center rounded-full border-[3px] border-solid border-brand-400 text-brand-400">
              <Mascot size={32} />
              <Text className="text-[9px] font-bold">官方认证</Text>
            </View>
          </View>
        </View>
      </View>
      <View className="mt-3 flex items-center justify-center gap-1 text-[12px] text-muted">
        <Icon name="shield-check" size={13} color="#8a8a93" /> 本证书由石榴籽官方认证颁发，真实可信，永久保存
      </View>
      <View className="mt-4 flex gap-2.5">
        <Button className="flex-1" openType={undefined} onClick={() => go(`/package-event/pages/detail/index?id=${event.id}`)} variant="outline">
          查看赛事
        </Button>
      </View>
      <View className="mt-2 text-center text-[12px] text-muted">点击右上角「···」即可分享证书给好友</View>
    </View>
  );
}
