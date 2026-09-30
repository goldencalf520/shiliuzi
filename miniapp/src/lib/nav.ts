import Taro from "@tarojs/taro";

const TABS = ["/pages/index/index", "/pages/events/index", "/pages/community/index", "/pages/mall/index", "/pages/me/index"];

/** Navigate to a mini program page (switchTab for tab pages; query strings on tabs go through storage) */
export function go(url: string) {
  const [path, qs] = url.split("?");
  if (TABS.includes(path)) {
    if (qs) Taro.setStorageSync(`tabq:${path}`, qs);
    Taro.switchTab({ url: path });
    return;
  }
  Taro.navigateTo({ url }).catch(() => Taro.redirectTo({ url }));
}

export function replace(url: string) {
  const path = url.split("?")[0];
  if (TABS.includes(path)) return go(url);
  Taro.redirectTo({ url });
}

export function back(fallback = "/pages/index/index") {
  if (Taro.getCurrentPages().length > 1) Taro.navigateBack();
  else go(fallback);
}

/** Query params handed to a tab page by go() (tabs cannot receive query strings) */
export function takeTabQuery(path: string): Record<string, string> {
  const key = `tabq:${path}`;
  const qs: string = Taro.getStorageSync(key) || "";
  if (qs) Taro.removeStorageSync(key);
  return Object.fromEntries(qs.split("&").filter(Boolean).map((kv) => kv.split("=").map(decodeURIComponent) as [string, string]));
}

/** Map web routes stored in data (message links, banners) to mini program pages */
export function fromWebLink(link?: string | null): string | null {
  if (!link) return null;
  const [p, qs] = link.split("?");
  const q = qs ? `?${qs}` : "";
  const m = (re: RegExp) => p.match(re);
  let r: RegExpMatchArray | null;
  if ((r = m(/^\/events\/(\d+)$/))) return `/package-event/pages/detail/index?id=${r[1]}`;
  if (p === "/events") return `/pages/events/index${q}`;
  if ((r = m(/^\/orders\/(\d+)$/))) return `/package-order/pages/detail/index?id=${r[1]}`;
  if ((r = m(/^\/tickets\/(\w+)$/))) return `/package-order/pages/ticket/index?code=${r[1]}`;
  if ((r = m(/^\/community\/(\d+)$/))) return `/package-community/pages/detail/index?id=${r[1]}`;
  if ((r = m(/^\/certificates\/(\d+)$/))) return `/package-order/pages/certificate/index?id=${r[1]}`;
  if ((r = m(/^\/mall\/products\/(\d+)$/))) return `/package-mall/pages/product/index?id=${r[1]}`;
  if (p === "/mall") return `/pages/mall/index${q}`;
  if (p === "/me/orders") return `/package-order/pages/list/index${q}`;
  if (p === "/me/events") return `/package-order/pages/my-events/index${q}`;
  if (p === "/me/coupons") return "/package-user/pages/coupons/index";
  if (p === "/tickets") return "/package-order/pages/ticket-list/index";
  if (p === "/organizer" || p.startsWith("/organizer/")) {
    if ((r = m(/^\/organizer\/events\/(\d+)$/))) return `/package-organizer/pages/event-edit/index?id=${r[1]}`;
    if (p === "/organizer/registrations") return `/package-organizer/pages/registrations/index${q}`;
    return "/package-organizer/pages/home/index";
  }
  if (p.startsWith("/merchant")) return "/package-merchant/pages/home/index";
  if (p === "/join") return `/package-user/pages/join/index${q}`;
  if (p === "/community") return "/pages/community/index";
  if (p === "/" || p === "") return "/pages/index/index";
  return null;
}

export function openWebLink(link?: string | null) {
  const url = fromWebLink(link);
  if (url) go(url);
}
