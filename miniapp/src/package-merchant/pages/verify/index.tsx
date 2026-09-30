import { View } from "@tarojs/components";
import { usePageData } from "@/lib/hooks";
import { useMe } from "@/lib/session";
import { ErrorView, Loading } from "@/components/ui";
import { MERCHANT_TABS, Scanner, WorkbenchBar, loadOrg } from "@/components/workbench";

export default function MerchantVerify() {
  const { me } = useMe();
  const { data, loading, error } = usePageData(() => loadOrg("merchant"), { reloadOnShow: false });
  if (loading && !data) return <Loading />;
  if (error) return <ErrorView message={error} />;
  return (
    <View className="min-h-screen bg-gradient-to-b from-brand-50 to-page">
      <Scanner as="merchant" operator={me?.nickname ?? ""} recordsUrl="/package-merchant/pages/records/index" />
      <WorkbenchBar items={MERCHANT_TABS} active="verify" />
    </View>
  );
}
