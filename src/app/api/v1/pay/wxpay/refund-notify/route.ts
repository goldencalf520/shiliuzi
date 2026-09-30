import { NextResponse, type NextRequest } from "next/server";
import { parseNotify } from "@/server/wechat";

/** Refund result callback. Refunds are recorded when requested; this only logs the final state. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  try {
    const r = parseNotify<{ out_trade_no: string; refund_status: string }>(req.headers, raw);
    console.info("[wxpay refund]", r.out_trade_no, r.refund_status);
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    console.error("[wxpay refund notify]", e);
    return NextResponse.json({ code: "FAIL", message: "invalid" }, { status: 400 });
  }
}
