import { pageOrg } from "@/server/auth";
import { NavBar } from "@/components/client";
import { Scanner } from "@/components/scanner";
import { MerchantTabBar } from "@/components/tabbar";

export const metadata = { title: "商家扫码核销" };

export default async function MerchantVerifyPage() {
  const { user } = await pageOrg("merchant", "/merchant/verify");
  return (
    <div className="min-h-dvh bg-gradient-to-b from-brand-50 to-page">
      <NavBar title="商家扫码核销" tone="brand" back={false} />
      <Scanner as="merchant" operator={user.nickname} recordsHref="/merchant/verify/records" />
      <MerchantTabBar active="verify" />
    </div>
  );
}
