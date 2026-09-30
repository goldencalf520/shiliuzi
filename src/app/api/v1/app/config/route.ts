import { route } from "@/server/api";
import { mockPayAllowed, wechatLoginEnabled, wechatPayEnabled } from "@/server/wechat";
import { isEmbeddedDb } from "@/server/db";

/** Capability flags so clients (web / mini program) can pick login & payment modes */
export const GET = route(async () => ({
  wechatLogin: wechatLoginEnabled(),
  wechatPay: wechatPayEnabled(),
  mockPay: mockPayAllowed(),
  demoSms: true,
  demoData: isEmbeddedDb(),
}));
