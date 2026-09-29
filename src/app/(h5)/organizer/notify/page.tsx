import { pageOrg } from "@/server/auth";
import { listOrgEvents } from "@/server/services/organizer";
import { NavBar } from "@/components/client";
import { NotifyForm } from "@/components/results-client";
import { Empty } from "@/components/ui";

export const metadata = { title: "发布通知" };

export default async function NotifyPage() {
  const { org } = await pageOrg("organizer", "/organizer/notify");
  const events = (await listOrgEvents(org.id)).filter((e) => e.event.status === "published");
  return (
    <div className="pb-8">
      <NavBar title="发布通知" tone="blue" />
      <div className="px-3 pt-3">
        {events.length ? <NotifyForm events={events.map((e) => ({ id: e.event.id, title: e.event.title }))} /> : <Empty title="暂无已上架赛事" />}
        <p className="mt-3 px-1 text-xs leading-relaxed text-muted">通知将以站内消息「赛事通知」发送给该赛事所有已支付的报名/购票用户。小程序上线后可同步推送订阅消息。</p>
      </div>
    </div>
  );
}
