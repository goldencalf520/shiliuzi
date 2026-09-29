import { z } from "zod";
import { route, readJson } from "@/server/api";
import { ApiError } from "@/server/errors";

/**
 * WeChat mini program login (phase 2).
 * Flow: wx.login() → code → POST here → code2session(openid) → find/create user by openid → return JWT.
 * Left unimplemented until WX_APPID / WX_SECRET are configured.
 */
export const POST = route(async (req) => {
  await readJson(req, z.object({ code: z.string() }));
  if (!process.env.WX_APPID || !process.env.WX_SECRET) throw new ApiError(501, "小程序登录尚未配置（WX_APPID / WX_SECRET）");
  throw new ApiError(501, "小程序登录将在小程序阶段接入");
});
