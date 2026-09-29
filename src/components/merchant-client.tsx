"use client";

import Link from "next/link";
import { api } from "@/lib/api";
import { Button, confirmDialog, promptDialog, useAction } from "./client";
import { btnClass } from "./ui";

export function MerchantOrderActions({ orderId, status, delivery }: { orderId: number; status: string; delivery: string }) {
  const [ship, shipping] = useAction((no: string) => api(`/merchant/orders/${orderId}/ship`, { body: { trackingNo: no } }), { success: "已发货" });
  const [refund, refunding] = useAction((action: "approve" | "reject") => api(`/merchant/orders/${orderId}/refund`, { body: { action } }), { success: "已处理" });
  if (status === "paid" && delivery === "express") {
    return (
      <Button
        size="xs"
        loading={shipping}
        onClick={async () => {
          const no = await promptDialog("请输入快递单号", "如：SF1234567890");
          if (no !== null) await ship(no || `SF${Date.now()}`);
        }}
      >
        发货
      </Button>
    );
  }
  if (status === "paid" && delivery === "pickup") {
    return (
      <Link href="/merchant/verify" className={btnClass("outline", "xs")}>
        去核销
      </Link>
    );
  }
  if (status === "refunding") {
    return (
      <div className="flex gap-2">
        <Button variant="ghost" size="xs" onClick={async () => (await confirmDialog("拒绝该退款申请？")) && refund("reject")}>
          拒绝
        </Button>
        <Button size="xs" loading={refunding} onClick={async () => (await confirmDialog("同意退款？款项将原路退回")) && refund("approve")}>
          同意退款
        </Button>
      </div>
    );
  }
  return null;
}
