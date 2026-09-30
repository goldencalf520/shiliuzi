import Taro from "@tarojs/taro";
import { API_BASE } from "./config";

const TOKEN_KEY = "slz_token";

export const getToken = (): string => Taro.getStorageSync(TOKEN_KEY) || "";
export const setToken = (t: string) => Taro.setStorageSync(TOKEN_KEY, t);
export const clearToken = () => Taro.removeStorageSync(TOKEN_KEY);

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

let redirecting = false;

/** Same contract as the web client: `{ code: 0, data }` or `{ code, message }` */
export async function api<T = unknown>(path: string, init: { method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE"; body?: unknown; silent401?: boolean } = {}): Promise<T> {
  const token = getToken();
  let res: Taro.request.SuccessCallbackResult<{ code: number; data?: T; message?: string }>;
  try {
    res = await Taro.request({
      url: `${API_BASE}/api/v1${path}`,
      method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
      data: init.body as Record<string, unknown> | undefined,
      header: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      timeout: 20000,
    });
  } catch {
    throw new ApiError(0, "网络开小差了，请稍后重试");
  }
  const json = res.data;
  if (res.statusCode === 401) {
    clearToken();
    if (!init.silent401 && !redirecting) {
      redirecting = true;
      const pages = Taro.getCurrentPages();
      const cur = pages[pages.length - 1];
      const back = cur ? `/${cur.route}${cur.options ? "?" + Object.entries(cur.options).map(([k, v]) => `${k}=${v}`).join("&") : ""}` : "";
      Taro.navigateTo({ url: `/pages/login/index?next=${encodeURIComponent(back)}` }).finally(() => (redirecting = false));
    }
    throw new ApiError(401, "请先登录");
  }
  if (res.statusCode >= 400 || !json || json.code !== 0) {
    throw new ApiError(res.statusCode, json?.message || `请求失败（${res.statusCode}）`);
  }
  return json.data as T;
}

/** Upload an image (already compressed by chooseMedia) → stored URL */
export async function uploadImage(filePath: string): Promise<string> {
  const token = getToken();
  const r = await Taro.uploadFile({
    url: `${API_BASE}/api/v1/upload`,
    filePath,
    name: "file",
    header: token ? { Authorization: `Bearer ${token}` } : {},
  });
  const json = JSON.parse(r.data as string) as { code: number; data?: { url: string }; message?: string };
  if (json.code !== 0 || !json.data) throw new ApiError(r.statusCode, json.message || "上传失败");
  return json.data.url;
}

/** Relative asset paths from the API (e.g. /images/x.webp) → absolute */
export function assetUrl(src?: string | null): string {
  if (!src) return "";
  if (src.startsWith("/")) return `${API_BASE}${src}`;
  return src;
}
