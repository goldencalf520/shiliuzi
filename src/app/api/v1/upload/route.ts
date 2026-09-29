import { route } from "@/server/api";
import { requireUser } from "@/server/auth";
import { ApiError } from "@/server/errors";

const MAX = 2 * 1024 * 1024;

/**
 * Image upload. Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is configured,
 * otherwise returns an inline data URL (fine for demos; the client already downsizes images).
 */
export const POST = route(async (req) => {
  const user = await requireUser();
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) throw new ApiError(400, "请选择图片");
  if (!file.type.startsWith("image/")) throw new ApiError(400, "仅支持图片");
  if (file.size > MAX) throw new ApiError(400, "图片不能超过 2MB");
  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const { put } = await import("@vercel/blob");
    const blob = await put(`uploads/${user.id}/${Date.now()}.jpg`, file, { access: "public", contentType: file.type });
    return { url: blob.url };
  }
  const buf = Buffer.from(await file.arrayBuffer());
  return { url: `data:${file.type};base64,${buf.toString("base64")}` };
});
