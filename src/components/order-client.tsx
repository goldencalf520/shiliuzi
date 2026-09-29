"use client";

import Link from "next/link";
import { Copy } from "lucide-react";
import { api } from "@/lib/api";
import { ApiButton, Button, promptDialog, toast, useAction } from "./client";
import { btnClass, cn } from "./ui";
import { yuan } from "@/shared/format";

export function CopyText({ text }: { text: string }) {
  return (
    <button
      className="inline-flex items-center gap-1"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          toast("已复制", "success");
        } catch {
          toast(text);
        }
      }}
    >
      {text}
      <Copy size={13} className="text-brand-400" />
    </button>
  );
}

export function OrderActions({
  orderId,
  kind,
  status,
  refund,
  firstTicket,
  eventId,
}: {
  orderId: number;
  kind: "event" | "mall";
  status: string;
  refund: { allowed: boolean; amount: number; reason: string; ratio: number } | null;
  firstTicket?: string;
  eventId?: number;
}) {
  const [requestRefund, refunding] = useAction((reason: string) => api(`/orders/${orderId}/refund`, { body: { reason } }), { success: "退款申请已提交" });
  return (
    <div className="flex gap-2 pt-1">
      {status === "paid" && refund && (
        <Button
          variant="ghost"
          className="flex-1"
          loading={refunding}
          onClick={async () => {
            if (!refund.allowed) return toast(refund.reason, "error");
            const reason = await promptDialog(
              <span>
                申请退款，预计可退 <b className="text-brand-500">¥{yuan(refund.amount)}</b>（{refund.ratio}%）
              </span>,
              "请填写退款原因（选填）",
            );
            if (reason !== null) await requestRefund(reason);
          }}
        >
          申请退款
        </Button>
      )}
      {status === "shipped" && (
        <ApiButton path={`/orders/${orderId}/confirm`} className="flex-1" success="已确认收货" confirmText="确认已收到商品？">
          确认收货
        </ApiButton>
      )}
      {firstTicket && (
        <Link href={`/tickets/${firstTicket}`} className={cn(btnClass("primary", "md"), "flex-1")}>
          {kind === "mall" ? "查看自提码" : "查看电子票"}
        </Link>
      )}
      {(status === "cancelled" || status === "refunded") && eventId && (
        <Link href={`/events/${eventId}`} className={cn(btnClass("outline", "md"), "flex-1")}>
          再次报名
        </Link>
      )}
    </div>
  );
}
