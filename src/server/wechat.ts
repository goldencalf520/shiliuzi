import "server-only";
import { createCipheriv, createDecipheriv, createSign, createVerify, randomBytes } from "node:crypto";
import { ApiError } from "./errors";

/**
 * WeChat mini program integration: login (code2Session), phone number, and WeChat Pay v3 (JSAPI).
 * Every feature is optional and switches on only when its credentials are configured.
 *
 *   WX_APPID / WX_SECRET                                  → 小程序登录 + 手机号
 *   WXPAY_MCHID / WXPAY_SERIAL_NO / WXPAY_PRIVATE_KEY     → 商户 API 证书（请求签名）
 *   WXPAY_APIV3_KEY                                       → 回调报文解密
 *   WXPAY_PUBLIC_KEY / WXPAY_PUBLIC_KEY_ID                → 微信支付公钥（回调验签）
 *   APP_URL (或 WXPAY_NOTIFY_URL)                          → 支付/退款回调地址
 */

const pem = (v?: string) => (v ? v.replace(/\\n/g, "\n") : "");

export const wechatLoginEnabled = () => !!(process.env.WX_APPID && process.env.WX_SECRET);

export const wechatPayEnabled = () =>
  !!(
    wechatLoginEnabled() &&
    process.env.WXPAY_MCHID &&
    process.env.WXPAY_SERIAL_NO &&
    process.env.WXPAY_PRIVATE_KEY &&
    process.env.WXPAY_APIV3_KEY &&
    process.env.WXPAY_PUBLIC_KEY
  );

/** Demo "mock" payment is allowed until real WeChat Pay is configured (or explicitly allowed). */
export const mockPayAllowed = () => !wechatPayEnabled() || process.env.ALLOW_MOCK_PAY === "1";

function notifyUrl(kind: "pay" | "refund") {
  const explicit = kind === "pay" ? process.env.WXPAY_NOTIFY_URL : process.env.WXPAY_REFUND_NOTIFY_URL;
  if (explicit) return explicit;
  const base = process.env.APP_URL || (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "");
  if (!base) throw new ApiError(500, "未配置 APP_URL，无法生成微信支付回调地址");
  return `${base.replace(/\/$/, "")}/api/v1/pay/wxpay/${kind === "pay" ? "notify" : "refund-notify"}`;
}

/* ───────────────────────── login ───────────────────────── */

export async function code2Session(code: string): Promise<{ openid: string; unionid?: string }> {
  const url = new URL("https://api.weixin.qq.com/sns/jscode2session");
  url.searchParams.set("appid", process.env.WX_APPID!);
  url.searchParams.set("secret", process.env.WX_SECRET!);
  url.searchParams.set("js_code", code);
  url.searchParams.set("grant_type", "authorization_code");
  const r = (await fetch(url).then((x) => x.json())) as { openid?: string; unionid?: string; errcode?: number; errmsg?: string };
  if (!r.openid) throw new ApiError(400, `微信登录失败：${r.errmsg ?? r.errcode ?? "unknown"}`);
  return { openid: r.openid, unionid: r.unionid };
}

let tokenCache: { token: string; expiresAt: number } | null = null;

async function accessToken(): Promise<string> {
  if (tokenCache && tokenCache.expiresAt > Date.now() + 60_000) return tokenCache.token;
  const r = (await fetch("https://api.weixin.qq.com/cgi-bin/stable_token", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ grant_type: "client_credential", appid: process.env.WX_APPID, secret: process.env.WX_SECRET }),
  }).then((x) => x.json())) as { access_token?: string; expires_in?: number; errmsg?: string };
  if (!r.access_token) throw new ApiError(502, `获取微信 access_token 失败：${r.errmsg ?? "unknown"}`);
  tokenCache = { token: r.access_token, expiresAt: Date.now() + (r.expires_in ?? 7200) * 1000 };
  return r.access_token;
}

/** getPhoneNumber button code → pure phone number */
export async function phoneFromCode(code: string): Promise<string> {
  const token = await accessToken();
  const r = (await fetch(`https://api.weixin.qq.com/wxa/business/getuserphonenumber?access_token=${token}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code }),
  }).then((x) => x.json())) as { phone_info?: { purePhoneNumber: string }; errmsg?: string };
  if (!r.phone_info?.purePhoneNumber) throw new ApiError(400, `获取手机号失败：${r.errmsg ?? "unknown"}`);
  return r.phone_info.purePhoneNumber;
}

/* ───────────────────────── WeChat Pay v3 ───────────────────────── */

const API = "https://api.mch.weixin.qq.com";

export function rsaSign(message: string, privateKeyPem = pem(process.env.WXPAY_PRIVATE_KEY)): string {
  return createSign("RSA-SHA256").update(message).sign(privateKeyPem, "base64");
}

export function rsaVerify(message: string, signature: string, publicKeyPem = pem(process.env.WXPAY_PUBLIC_KEY)): boolean {
  try {
    return createVerify("RSA-SHA256").update(message).verify(publicKeyPem, signature, "base64");
  } catch {
    return false;
  }
}

const nonce = () => randomBytes(16).toString("hex");

async function wxpayRequest<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const ts = Math.floor(Date.now() / 1000).toString();
  const n = nonce();
  const payload = body ? JSON.stringify(body) : "";
  const signature = rsaSign(`${method}\n${path}\n${ts}\n${n}\n${payload}\n`);
  const auth = `WECHATPAY2-SHA256-RSA2048 mchid="${process.env.WXPAY_MCHID}",nonce_str="${n}",signature="${signature}",timestamp="${ts}",serial_no="${process.env.WXPAY_SERIAL_NO}"`;
  const headers: Record<string, string> = { Authorization: auth, Accept: "application/json", "Content-Type": "application/json" };
  if (process.env.WXPAY_PUBLIC_KEY_ID) headers["Wechatpay-Serial"] = process.env.WXPAY_PUBLIC_KEY_ID;
  const res = await fetch(`${API}${path}`, { method, headers, body: payload || undefined });
  const text = await res.text();
  const json = text ? JSON.parse(text) : {};
  if (!res.ok) throw new ApiError(502, `微信支付请求失败：${json.message ?? res.status}`);
  return json as T;
}

export interface RequestPaymentParams {
  appId: string;
  timeStamp: string;
  nonceStr: string;
  package: string;
  signType: "RSA";
  paySign: string;
}

/** Parameters for wx.requestPayment, signed with the merchant private key */
export function buildRequestPayment(prepayId: string, privateKeyPem?: string, appId = process.env.WX_APPID!): RequestPaymentParams {
  const timeStamp = Math.floor(Date.now() / 1000).toString();
  const nonceStr = nonce();
  const pkg = `prepay_id=${prepayId}`;
  return { appId, timeStamp, nonceStr, package: pkg, signType: "RSA", paySign: rsaSign(`${appId}\n${timeStamp}\n${nonceStr}\n${pkg}\n`, privateKeyPem) };
}

export async function jsapiPrepay(opts: { orderNo: string; description: string; amount: number; openid: string; expireAt?: Date | null }) {
  const r = await wxpayRequest<{ prepay_id: string }>("POST", "/v3/pay/transactions/jsapi", {
    appid: process.env.WX_APPID,
    mchid: process.env.WXPAY_MCHID,
    description: opts.description.slice(0, 120),
    out_trade_no: opts.orderNo,
    time_expire: opts.expireAt ? opts.expireAt.toISOString().replace(/\.\d{3}Z$/, "+00:00") : undefined,
    notify_url: notifyUrl("pay"),
    amount: { total: opts.amount, currency: "CNY" },
    payer: { openid: opts.openid },
  });
  return buildRequestPayment(r.prepay_id);
}

export async function queryTransaction(orderNo: string) {
  return wxpayRequest<{ trade_state: string; transaction_id?: string; amount?: { total: number } }>(
    "GET",
    `/v3/pay/transactions/out-trade-no/${encodeURIComponent(orderNo)}?mchid=${process.env.WXPAY_MCHID}`,
  );
}

export async function requestWxRefund(opts: { orderNo: string; refundNo: string; refund: number; total: number; reason?: string }) {
  return wxpayRequest<{ status: string; refund_id: string }>("POST", "/v3/refund/domestic/refunds", {
    out_trade_no: opts.orderNo,
    out_refund_no: opts.refundNo,
    reason: opts.reason?.slice(0, 80),
    notify_url: notifyUrl("refund"),
    amount: { refund: opts.refund, total: opts.total, currency: "CNY" },
  });
}

/* ── notify (callback) handling ── */

export interface NotifyResource {
  algorithm: string;
  ciphertext: string;
  associated_data?: string;
  nonce: string;
}

/** AEAD_AES_256_GCM decrypt with the APIv3 key */
export function decryptResource<T>(r: NotifyResource, apiV3Key = process.env.WXPAY_APIV3_KEY!): T {
  const buf = Buffer.from(r.ciphertext, "base64");
  const tag = buf.subarray(buf.length - 16);
  const data = buf.subarray(0, buf.length - 16);
  const decipher = createDecipheriv("aes-256-gcm", Buffer.from(apiV3Key, "utf8"), Buffer.from(r.nonce, "utf8"));
  decipher.setAuthTag(tag);
  if (r.associated_data) decipher.setAAD(Buffer.from(r.associated_data, "utf8"));
  const plain = Buffer.concat([decipher.update(data), decipher.final()]).toString("utf8");
  return JSON.parse(plain) as T;
}

/** Test helper: the inverse of decryptResource (used by scripts/test-wxpay.ts) */
export function encryptResource(obj: unknown, apiV3Key: string, associated = "transaction"): NotifyResource {
  const n = randomBytes(6).toString("hex");
  const cipher = createCipheriv("aes-256-gcm", Buffer.from(apiV3Key, "utf8"), Buffer.from(n, "utf8"));
  cipher.setAAD(Buffer.from(associated, "utf8"));
  const enc = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final(), cipher.getAuthTag()]);
  return { algorithm: "AEAD_AES_256_GCM", ciphertext: enc.toString("base64"), associated_data: associated, nonce: n };
}

/** Verify the callback's platform signature and decrypt it. Rejects stale (>5 min) timestamps. */
export function parseNotify<T>(headers: Headers, rawBody: string): T {
  const ts = headers.get("wechatpay-timestamp") ?? "";
  const n = headers.get("wechatpay-nonce") ?? "";
  const sig = headers.get("wechatpay-signature") ?? "";
  if (!ts || !n || !sig) throw new ApiError(401, "缺少微信支付签名头");
  if (Math.abs(Date.now() / 1000 - Number(ts)) > 300) throw new ApiError(401, "回调时间戳已过期");
  if (!rsaVerify(`${ts}\n${n}\n${rawBody}\n`, sig)) throw new ApiError(401, "回调签名验证失败");
  const body = JSON.parse(rawBody) as { resource: NotifyResource };
  return decryptResource<T>(body.resource);
}
