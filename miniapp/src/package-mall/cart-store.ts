import Taro from "@tarojs/taro";

export interface CheckoutLine {
  productId: number;
  qty: number;
  spec: string;
  cartItemId?: number;
}

/** Hand-off from product/cart pages to checkout (avoids huge query strings) */
export const setCheckout = (lines: CheckoutLine[]) => Taro.setStorageSync("checkout:lines", lines);
export const getCheckout = (): CheckoutLine[] => Taro.getStorageSync("checkout:lines") || [];
