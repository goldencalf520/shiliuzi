import { z } from "zod";
import { route, readJson } from "@/server/api";
import { signToken, verifyWxTicket } from "@/server/auth";
import { bindOpenid, loginWithVerifiedPhone } from "@/server/services/users";
import { phoneFromCode } from "@/server/wechat";

/** getPhoneNumber button code + openid ticket → account (created if needed), openid bound, token issued */
export const POST = route(async (req) => {
  const { ticket, phoneCode } = await readJson(req, z.object({ ticket: z.string(), phoneCode: z.string() }));
  const openid = await verifyWxTicket(ticket);
  const phone = await phoneFromCode(phoneCode);
  const user = await loginWithVerifiedPhone(phone);
  await bindOpenid(user.id, openid);
  return { token: await signToken(user.id), user: { id: user.id, nickname: user.nickname, role: user.role } };
});
