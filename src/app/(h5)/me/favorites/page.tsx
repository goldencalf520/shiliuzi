import { pageUser } from "@/server/auth";
import { listFavoriteEvents } from "@/server/services/events";
import { NavBar } from "@/components/client";
import { EventRow } from "@/components/event";
import { Empty, LinkButton } from "@/components/ui";

export const metadata = { title: "我的收藏" };

export default async function FavoritesPage() {
  const user = await pageUser("/me/favorites");
  const list = await listFavoriteEvents(user.id);
  return (
    <div className="pb-8">
      <NavBar title="我的收藏" />
      <div className="space-y-2.5 px-3 pt-2">
        {list.length === 0 ? <Empty title="还没有收藏赛事" action={<LinkButton href="/events" className="w-full">去发现赛事</LinkButton>} /> : list.map((e) => <EventRow key={e.id} e={e} />)}
      </div>
    </div>
  );
}
