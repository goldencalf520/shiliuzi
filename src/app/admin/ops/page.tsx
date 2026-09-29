import { adminBanners, adminTags } from "@/server/services/admin";
import { Panel } from "@/components/admin/ui";
import { BannerManager, BroadcastForm, TagManager } from "@/components/admin/ops-client";

export const metadata = { title: "运营配置" };

export default async function AdminOps() {
  const [banners, tags] = await Promise.all([adminBanners(), adminTags()]);
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <Panel title="首页 / 商城轮播图" className="xl:col-span-2">
        <BannerManager banners={banners.map((b) => ({ id: b.id, position: b.position as "home" | "mall", title: b.title, image: b.image, link: b.link ?? "", sort: b.sort, enabled: b.enabled }))} />
      </Panel>
      <Panel title="赛事标签库">
        <TagManager tags={tags.map((t) => ({ id: t.id, name: t.name, sort: t.sort, enabled: t.enabled }))} />
      </Panel>
      <Panel title="系统公告（站内信群发）">
        <BroadcastForm />
      </Panel>
    </div>
  );
}
