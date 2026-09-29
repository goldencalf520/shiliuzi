import { z } from "zod";
import { route, readJson } from "@/server/api";
import { demoSmsCode } from "@/server/services/users";
import { assert } from "@/server/errors";

// No SMS provider is wired yet — the demo code is returned so the UI can auto-fill it.
export const POST = route(async (req) => {
  const { phone } = await readJson(req, z.object({ phone: z.string() }));
  assert(/^1\d{10}$/.test(phone), 400, "请输入正确的手机号");
  return { sent: true, demoCode: demoSmsCode() };
});
