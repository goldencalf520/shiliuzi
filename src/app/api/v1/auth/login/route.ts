import { z } from "zod";
import { route, readJson } from "@/server/api";
import { loginWithPhone } from "@/server/services/users";
import { setSessionCookie, signToken } from "@/server/auth";

export const POST = route(async (req) => {
  const { phone, code } = await readJson(req, z.object({ phone: z.string(), code: z.string() }));
  const user = await loginWithPhone(phone, code);
  const token = await signToken(user.id);
  await setSessionCookie(token);
  // `token` is returned for Bearer-auth clients (WeChat mini program)
  return { token, user: { id: user.id, nickname: user.nickname, role: user.role } };
});
