import Taro from "@tarojs/taro";
import { api } from "./api";

let cfg: { wechatPay: boolean; mockPay: boolean } | null = null;
export async function payConfig() {
  if (!cfg) cfg = await api<{ wechatPay: boolean; mockPay: boolean }>("/app/config").catch(() => ({ wechatPay: false, mockPay: true }));
  return cfg;
}

/**
 * Pay an order.
 *  - WeChat Pay configured + running inside WeChat: prepay → wx.requestPayment → sync status
 *  - otherwise: demo mock payment
 * Returns true when the order is paid.
 */
export async function payOrder(orderId: number): Promise<boolean> {
  const c = await payConfig();
  if (c.wechatPay && process.env.TARO_ENV === "weapp") {
    const r = await api<{ payment: Taro.requestPayment.Option | null; status: string }>(`/orders/${orderId}/pay`, { body: { channel: "wxpay" } });
    if (!r.payment) return r.status === "paid";
    try {
      await Taro.requestPayment({ ...r.payment });
    } catch (e) {
      const msg = (e as { errMsg?: string }).errMsg ?? "";
      if (msg.includes("cancel")) throw new Error("已取消支付");
      throw new Error("支付失败，请重试");
    }
    // The signed callback marks the order paid; sync covers a delayed callback
    for (let i = 0; i < 5; i++) {
      const s = await api<{ status: string }>(`/orders/${orderId}/sync`, { body: {} });
      if (s.status === "paid") return true;
      await new Promise((res) => setTimeout(res, 1200));
    }
    return false;
  }
  const r = await api<{ status: string }>(`/orders/${orderId}/pay`, { body: { channel: "mock" } });
  return r.status === "paid";
}
