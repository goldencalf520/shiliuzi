import { View } from "@tarojs/components";
import { usePageData } from "@/lib/hooks";
import { useMe } from "@/lib/session";
import { ErrorView, Loading } from "@/components/ui";
import { Scanner, loadOrg } from "@/components/workbench";

export default function OrganizerVerify() {
  const { me } = useMe();
  const { data, loading, error } = usePageData(() => loadOrg("organizer"), { reloadOnShow: false });
  if (loading && !data) return <Loading />;
  if (error) return <ErrorView message={error} />;
  return (
    <View className="min-h-screen bg-gradient-to-b from-sky-50 to-page">
      <Scanner as="organizer" operator={me?.nickname ?? ""} recordsUrl="/package-organizer/pages/records/index" />
    </View>
  );
}
