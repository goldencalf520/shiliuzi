/**
 * Browser-side API client for /api/v1. The mini program will use the same endpoints
 * with `Authorization: Bearer <token>` instead of the cookie.
 */
export class ApiClientError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function api<T = unknown>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(`/api/v1${path}`, {
    method: init.method ?? (init.body !== undefined ? "POST" : "GET"),
    headers: init.body !== undefined ? { "Content-Type": "application/json" } : undefined,
    body: init.body !== undefined ? JSON.stringify(init.body) : undefined,
    credentials: "same-origin",
  });
  let json: { code: number; data?: T; message?: string } | null = null;
  try {
    json = await res.json();
  } catch {
    /* non-JSON */
  }
  if (res.status === 401 && typeof window !== "undefined") {
    const next = window.location.pathname + window.location.search;
    window.location.href = `/login?next=${encodeURIComponent(next)}`;
    throw new ApiClientError(401, "请先登录");
  }
  if (!res.ok || !json || json.code !== 0) {
    throw new ApiClientError(res.status, json?.message || `请求失败（${res.status}）`);
  }
  return json.data as T;
}

/** Downscale an image file in the browser and upload it; returns the stored URL. */
export async function uploadImage(file: File, maxSide = 1200): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  const blob: Blob = await new Promise((r) => canvas.toBlob((b) => r(b!), "image/jpeg", 0.82));
  const form = new FormData();
  form.append("file", blob, "image.jpg");
  const res = await fetch("/api/v1/upload", { method: "POST", body: form });
  const json = await res.json();
  if (!res.ok || json.code !== 0) throw new ApiClientError(res.status, json.message || "上传失败");
  return json.data.url as string;
}
