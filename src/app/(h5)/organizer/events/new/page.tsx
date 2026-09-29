import { pageOrg } from "@/server/auth";
import { NavBar } from "@/components/client";
import { EventBasicForm } from "@/components/organizer-client";

export const metadata = { title: "新增赛事" };

export default async function NewEventPage() {
  await pageOrg("organizer", "/organizer/events/new");
  return (
    <div>
      <NavBar title="新增赛事" />
      <EventBasicForm />
    </div>
  );
}
