import { route, query } from "@/server/api";
import { requireUser } from "@/server/auth";
import { listMessages, unreadByCategory } from "@/server/services/messages";

export const GET = route(async (req) => {
  const user = await requireUser();
  const [list, unread] = await Promise.all([listMessages(user.id, query(req).str("category")), unreadByCategory(user.id)]);
  return { list, unread };
});
