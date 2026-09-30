export default defineAppConfig({
  pages: ["pages/index/index", "pages/events/index", "pages/community/index", "pages/mall/index", "pages/me/index", "pages/login/index"],
  subPackages: [
    { root: "package-event", pages: ["pages/detail/index", "pages/tickets/index", "pages/agreement/index", "pages/participants/index", "pages/confirm/index"] },
    {
      root: "package-order",
      pages: ["pages/detail/index", "pages/success/index", "pages/list/index", "pages/ticket-list/index", "pages/ticket/index", "pages/my-events/index", "pages/certificate/index"],
    },
    {
      root: "package-user",
      pages: ["pages/verify/index", "pages/participants/index", "pages/addresses/index", "pages/coupons/index", "pages/messages/index", "pages/profile/index", "pages/favorites/index", "pages/join/index"],
    },
    { root: "package-community", pages: ["pages/detail/index", "pages/publish/index"] },
    { root: "package-mall", pages: ["pages/product/index", "pages/cart/index", "pages/checkout/index"] },
    { root: "package-merchant", pages: ["pages/home/index", "pages/products/index", "pages/product-edit/index", "pages/orders/index", "pages/verify/index", "pages/records/index", "pages/perks/index"] },
    {
      root: "package-organizer",
      pages: [
        "pages/home/index",
        "pages/events/index",
        "pages/event-edit/index",
        "pages/event-basic/index",
        "pages/event-detail/index",
        "pages/registrations/index",
        "pages/verify/index",
        "pages/records/index",
        "pages/results/index",
        "pages/notify/index",
        "pages/data/index",
      ],
    },
  ],
  preloadRule: {
    "pages/index/index": { network: "all", packages: ["package-event"] },
    "pages/me/index": { network: "all", packages: ["package-order", "package-user"] },
  },
  window: {
    backgroundTextStyle: "light",
    navigationBarBackgroundColor: "#ffffff",
    navigationBarTitleText: "爱我石榴籽",
    navigationBarTextStyle: "black",
    backgroundColor: "#f6f6f8",
  },
  tabBar: {
    color: "#8a8a93",
    selectedColor: "#fc2a74",
    backgroundColor: "#ffffff",
    borderStyle: "white",
    list: [
      { pagePath: "pages/index/index", text: "首页", iconPath: "assets/tab/home.png", selectedIconPath: "assets/tab/home-on.png" },
      { pagePath: "pages/events/index", text: "赛事", iconPath: "assets/tab/events.png", selectedIconPath: "assets/tab/events-on.png" },
      { pagePath: "pages/community/index", text: "社区", iconPath: "assets/tab/community.png", selectedIconPath: "assets/tab/community-on.png" },
      { pagePath: "pages/mall/index", text: "商城", iconPath: "assets/tab/mall.png", selectedIconPath: "assets/tab/mall-on.png" },
      { pagePath: "pages/me/index", text: "我的", iconPath: "assets/tab/me.png", selectedIconPath: "assets/tab/me-on.png" },
    ],
  },
  requiredPrivateInfos: ["chooseLocation", "chooseAddress"],
  lazyCodeLoading: "requiredComponents",
});
