import Taro from "@tarojs/taro";
import { Text, View } from "@tarojs/components";
import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { refreshMe, signOut, useMe } from "@/lib/session";
import { go } from "@/lib/nav";
import { confirm } from "@/lib/ui";
import { Avatar, Badge, Button, Card, Icon, Mascot, cn } from "@/components/ui";
import type { IconName } from "@/components/icon-data";
import { ORG_STATUS, type OrgStatus } from "@shared/constants";
import { maskPhone } from "@shared/format";

interface Summary {
  coupons: number;
  stubs: number;
  favorites: number;
  unread: number;
  orgs: { type: string; status: string; name: string }[];
}

export default function Me() {
  const { me, ready } = useMe();
  const { data: sum } = usePageData(async () => {
    await refreshMe();
    return api<Summary>("/me/summary", { silent401: true }).catch(() => null);
  });

  if (ready && !me) {
    return (
      <View className="flex min-h-screen flex-col items-center bg-brand-soft px-8 pt-24 text-center">
        <Mascot size={120} mood="wink" />
        <View className="mt-4 text-[18px] font-bold">登录后享受更多服务</View>
        <View className="mt-1 text-[13px] text-muted">报名赛事、管理电子票、领取票根福利</View>
        <Button size="lg" className="mt-8 w-full" onClick={() => go("/pages/login/index")}>
          登录 / 注册
        </Button>
      </View>
    );
  }
  if (!me) return <View />;
  const merchant = sum?.orgs.find((o) => o.type === "merchant");
  const organizer = sum?.orgs.find((o) => o.type === "organizer");
  const grid = (items: { l: string; url: string; icon: IconName; color: string; badge?: number }[]) => (
    <View className="flex">
      {items.map((x) => (
        <View key={x.l} className="relative flex flex-1 flex-col items-center gap-1.5 text-[13px]" onClick={() => go(x.url)}>
          <Icon name={x.icon} size={24} color={x.color} />
          {x.l}
          {!!x.badge && <Text className="absolute -top-1 right-3 rounded-full bg-brand-500 px-1.5 text-[10px] text-white">{x.badge}</Text>}
        </View>
      ))}
    </View>
  );
  return (
    <View className="min-h-screen pb-6">
      <View className="bg-brand-gradient px-4 pt-2 pb-20">
        <View className="flex justify-end gap-4">
          <View onClick={() => go("/package-user/pages/profile/index")}>
            <Icon name="settings" size={22} color="#fff" />
          </View>
          <View className="relative" onClick={() => go("/package-user/pages/messages/index")}>
            <Icon name="messages-square" size={22} color="#fff" />
            {!!sum?.unread && <Text className="absolute -top-1 -right-2 min-w-4 rounded-full bg-white px-1 text-center text-[10px] leading-4 font-bold text-brand-500">{sum.unread}</Text>}
          </View>
        </View>
      </View>
      <View className="relative z-10 -mt-16 px-3">
        <Card className="flex items-center gap-3 p-4" onClick={() => go("/package-user/pages/profile/index")}>
          <Avatar src={me.avatar} size={64} />
          <View className="min-w-0 flex-1">
            <View className="text-[18px] font-bold">{me.nickname}</View>
            <View className="mt-1 flex gap-1.5">
              {me.realName ? <Badge>已实名认证</Badge> : <Badge tone="gray">未实名</Badge>}
              <Badge tone="orange">Lv.{me.level}</Badge>
            </View>
            <View className="mt-1 text-[12px] text-muted">📱 {maskPhone(me.phone)}</View>
          </View>
          <Icon name="chevron-right" size={18} color="#d1d5db" />
        </Card>

        <View className="mt-3 flex items-center gap-3 rounded-card bg-gradient-to-r from-brand-50 to-white p-4 shadow-card">
          <View className="flex-1">
            <View className="text-[16px] font-bold">爱我石榴籽 ❤️</View>
            <View className="text-[12px] text-muted">参与赛事，赢积分兑好礼！</View>
          </View>
          <Mascot size={50} mood="cheer" />
          <Button size="sm" onClick={() => go("/pages/events/index")}>
            去赚积分
          </Button>
        </View>

        <Card className="mt-3 flex py-4 text-center">
          {[
            { v: me.points, l: "石榴籽积分", url: "/package-user/pages/coupons/index" },
            { v: sum?.coupons ?? 0, l: "优惠券", url: "/package-user/pages/coupons/index" },
            { v: sum?.stubs ?? 0, l: "票根", url: "/package-order/pages/ticket-list/index" },
            { v: sum?.favorites ?? 0, l: "收藏", url: "/package-user/pages/favorites/index" },
          ].map((x, i) => (
            <View key={x.l} className={cn("flex-1", i && "border-0 border-l border-solid border-line")} onClick={() => go(x.url)}>
              <View className="text-[20px] font-bold">{x.v}</View>
              <View className="text-[12px] text-muted">{x.l}</View>
            </View>
          ))}
        </Card>

        <Card className="mt-3 p-4">
          <View className="mb-3 flex items-center justify-between">
            <Text className="font-bold">我的票证</Text>
            <Text className="text-[12px] text-muted" onClick={() => go("/package-order/pages/ticket-list/index")}>
              全部票证 ›
            </Text>
          </View>
          {grid([
            { l: "报名", url: "/package-order/pages/my-events/index?tab=reg", icon: "clipboard-list", color: "#f43f5e" },
            { l: "观赛票", url: "/package-order/pages/my-events/index?tab=watch", icon: "ticket", color: "#0ea5e9" },
            { l: "电子票", url: "/package-order/pages/ticket-list/index", icon: "ticket-check", color: "#f97316" },
            { l: "成绩证书", url: "/package-order/pages/my-events/index?tab=cert", icon: "file-badge", color: "#8b5cf6" },
          ])}
        </Card>

        <Card className="mt-3 p-4">
          <View className="mb-3 flex items-center justify-between">
            <Text className="font-bold">我的订单</Text>
            <Text className="text-[12px] text-muted" onClick={() => go("/package-order/pages/list/index")}>
              全部订单 ›
            </Text>
          </View>
          {grid([
            { l: "赛事订单", url: "/package-order/pages/list/index?kind=event", icon: "clipboard-list", color: "#f43f5e" },
            { l: "商城订单", url: "/package-order/pages/list/index?kind=mall", icon: "shopping-bag", color: "#f97316" },
            { l: "购物车", url: "/package-mall/pages/cart/index", icon: "shopping-cart", color: "#10b981" },
            { l: "退款售后", url: "/package-order/pages/list/index?status=refund", icon: "undo-2", color: "#3b82f6" },
          ])}
        </Card>

        <View className="mt-3 flex gap-2.5">
          <View
            className="flex-1 rounded-card bg-gradient-to-br from-sky-50 to-blue-100 p-3.5 shadow-card"
            onClick={() => go(merchant?.status === "approved" ? "/package-merchant/pages/home/index" : "/package-user/pages/join/index?type=merchant")}
          >
            <View className="flex items-center gap-1 font-bold text-blue-600">
              商家工作台 {merchant && merchant.status !== "approved" && <Badge tone="orange">{ORG_STATUS[merchant.status as OrgStatus]}</Badge>}
            </View>
            <View className="mt-1 text-[11px] leading-relaxed text-muted">{merchant?.status === "approved" ? "商品、订单、扫码核销、数据" : "入驻成为合作商家，用票根拉新客"}</View>
          </View>
          <View
            className="flex-1 rounded-card bg-gradient-to-br from-brand-50 to-rose-100 p-3.5 shadow-card"
            onClick={() => go(organizer?.status === "approved" ? "/package-organizer/pages/home/index" : "/package-user/pages/join/index?type=organizer")}
          >
            <View className="flex items-center gap-1 font-bold text-brand-600">
              赛事方工作台 {organizer && organizer.status !== "approved" && <Badge tone="orange">{ORG_STATUS[organizer.status as OrgStatus]}</Badge>}
            </View>
            <View className="mt-1 text-[11px] leading-relaxed text-muted">{organizer?.status === "approved" ? "赛事管理、报名审核、票务核销" : "发布赛事，高效管理报名与票务"}</View>
          </View>
        </View>

        <Card className="mt-3 px-4">
          {(
            [
              { l: "实名认证", url: "/package-user/pages/verify/index", icon: "badge-check", color: "#10b981", v: me.realName ? "已认证" : "去认证" },
              { l: "报名人管理", url: "/package-user/pages/participants/index", icon: "users", color: "#f43f5e" },
              { l: "收货地址", url: "/package-user/pages/addresses/index", icon: "map-pin", color: "#f97316" },
              { l: "消息中心", url: "/package-user/pages/messages/index", icon: "bell", color: "#3b82f6", v: sum?.unread ? `${sum.unread} 条未读` : "" },
            ] as { l: string; url: string; icon: IconName; color: string; v?: string }[]
          ).map((x) => (
            <View key={x.l} className="flex items-center gap-3 border-0 border-b border-solid border-line py-3.5 text-[14px]" onClick={() => go(x.url)}>
              <Icon name={x.icon} size={19} color={x.color} />
              {x.l}
              <Text className="ml-auto text-[12px] text-muted">{x.v}</Text>
              <Icon name="chevron-right" size={16} color="#d1d5db" />
            </View>
          ))}
          <View className="flex items-center gap-3 border-0 border-b border-solid border-line py-3.5 text-[14px]" onClick={() => Taro.makePhoneCall({ phoneNumber: "4008888888" }).catch(() => {})}>
            <Icon name="headphones" size={19} color="#0ea5e9" />
            客服与反馈
            <Text className="ml-auto text-[12px] text-muted">400-888-8888</Text>
          </View>
          <View
            className="flex items-center gap-3 py-3.5 text-[14px]"
            onClick={async () => {
              if (await confirm("确定退出登录吗？")) await signOut();
            }}
          >
            <Icon name="log-out" size={19} color="#9ca3af" />
            退出登录
          </View>
        </Card>
      </View>
    </View>
  );
}
