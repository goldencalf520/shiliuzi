import { z } from "zod";
import { route, readJson } from "@/server/api";
import { bindOpenid, loginWithPhone } from "@/server/services/users";
import { setSessionCookie, signToken, verifyWxTicket } from "@/server/auth";

export const POST = route(async (req) => {
  const { phone, code, wxTicket } = await readJson(req, z.object({ phone: z.string(), code: z.string(), wxTicket: z.string().optional() }));
  const user = await loginWithPhone(phone, code);
  // Mini program: bind the WeChat openid obtained from /auth/wechat
  if (wxTicket) await bindOpenid(user.id, await verifyWxTicket(wxTicket));
  const token = await signToken(user.id);
  await setSessionCookie(token);
  // `token` is returned for Bearer-auth clients (WeChat mini program)
  return { token, user: { id: user.id, nickname: user.nickname, role: user.role } };
});
