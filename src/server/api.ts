import "server-only";
import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { ApiError } from "./errors";

export { ApiError };

type Handler<C> = (req: NextRequest, ctx: C) => Promise<unknown>;

/** Wrap a route handler: `{ code: 0, data }` on success, `{ code, message }` on failure. */
export function route<C = { params: Promise<Record<string, string>> }>(fn: Handler<C>) {
  return async (req: NextRequest, ctx: C) => {
    try {
      const data = await fn(req, ctx);
      if (data instanceof Response) return data;
      return NextResponse.json({ code: 0, data: data ?? null });
    } catch (err) {
      if (err instanceof ApiError) {
        return NextResponse.json({ code: err.code, message: err.message }, { status: err.status });
      }
      if (err instanceof z.ZodError) {
        const first = err.issues[0];
        return NextResponse.json(
          { code: 400, message: first ? `${first.path.join(".") || "参数"}: ${first.message}` : "参数错误" },
          { status: 400 },
        );
      }
      console.error("[api]", req.method, req.nextUrl.pathname, err);
      return NextResponse.json({ code: 500, message: "服务开小差了，请稍后重试" }, { status: 500 });
    }
  };
}

export async function readJson<T extends z.ZodType>(req: NextRequest, schema: T): Promise<z.infer<T>> {
  let raw: unknown = {};
  try {
    raw = await req.json();
  } catch {
    raw = {};
  }
  return schema.parse(raw);
}

export async function idParam(ctx: { params: Promise<Record<string, string>> }, key = "id"): Promise<number> {
  const v = Number((await ctx.params)[key]);
  if (!Number.isInteger(v) || v <= 0) throw new ApiError(400, "无效的 ID");
  return v;
}

export function query(req: NextRequest) {
  const sp = req.nextUrl.searchParams;
  return {
    str: (k: string) => sp.get(k) || undefined,
    num: (k: string) => (sp.get(k) ? Number(sp.get(k)) : undefined),
    page: Math.max(1, Number(sp.get("page") || 1)),
    size: Math.min(50, Math.max(1, Number(sp.get("size") || 20))),
  };
}
