import { z } from "zod";
import { route, readJson } from "@/server/api";
import { signToken, signWxTicket } from "@/server/auth";
import { ApiError } from "@/server/errors";
import { userByOpenid } from "@/server/services/users";
import { code2Session, wechatLoginEnabled } from "@/server/wechat";

/**
 * Mini program login: wx.login() code → openid.
 *  - openid already bound → { token, user }
 *  - otherwise → { needPhone: true, ticket } ; bind via /auth/wechat/phone (getPhoneNumber) or /auth/login (SMS) with `wxTicket`
 */
export const POST = route(async (req) => {
  const { code } = await readJson(req, z.object({ code: z.string().min(1) }));
  if (!wechatLoginEnabled()) throw new ApiError(501, "小程序登录尚未配置（WX_APPID / WX_SECRET），请使用手机号登录");
  const { openid } = await code2Session(code);
  const user = await userByOpenid(openid);
  if (user) {
    return { token: await signToken(user.id), user: { id: user.id, nickname: user.nickname, role: user.role } };
  }
  return { needPhone: true, ticket: await signWxTicket(openid) };
});
