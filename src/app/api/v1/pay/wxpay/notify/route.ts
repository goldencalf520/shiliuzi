import { NextResponse, type NextRequest } from "next/server";
import { eq } from "drizzle-orm";
import { getDb, schema as s } from "@/server/db";
import { parseNotify } from "@/server/wechat";
import { markOrderPaid } from "@/server/services/orders";

interface Transaction {
  out_trade_no: string;
  transaction_id: string;
  trade_state: string;
  amount: { total: number };
}

/** WeChat Pay v3 payment callback — signature verified with the platform public key, body AES-GCM decrypted. */
export async function POST(req: NextRequest) {
  const raw = await req.text();
  try {
    const tx = parseNotify<Transaction>(req.headers, raw);
    if (tx.trade_state === "SUCCESS") {
      const db = await getDb();
      const [o] = await db.select({ id: s.orders.id }).from(s.orders).where(eq(s.orders.orderNo, tx.out_trade_no));
      if (!o) return NextResponse.json({ code: "FAIL", message: "order not found" }, { status: 404 });
      await markOrderPaid(o.id, { payMethod: "wxpay", tradeNo: tx.transaction_id, amount: tx.amount.total });
    }
    return new NextResponse(null, { status: 204 });
  } catch (e) {
    console.error("[wxpay notify]", e);
    return NextResponse.json({ code: "FAIL", message: e instanceof Error ? e.message : "error" }, { status: 400 });
  }
}
