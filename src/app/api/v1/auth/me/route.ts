import { route } from "@/server/api";
import { getCurrentUser } from "@/server/auth";

export const GET = route(async () => {
  const u = await getCurrentUser();
  if (!u) return null;
  const { idNoHash: _h, ...safe } = u;
  void _h;
  return safe;
});
