import { View } from "@tarojs/components";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { Empty, Loading } from "@/components/ui";
import { EventRow } from "@/components/biz";
import type { EventCard } from "@/lib/types";

export default function Favorites() {
  const { data, loading } = usePageData(() => api<EventCard[]>("/me/favorites"));
  if (loading && !data) return <Loading />;
  return (
    <View className="px-3 pt-3">
      {!data?.length ? (
        <Empty title="还没有收藏赛事" />
      ) : (
        data.map((e) => (
          <View key={e.id} className="mb-2.5">
            <EventRow e={e} />
          </View>
        ))
      )}
    </View>
  );
}
