import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { Loading } from "@/components/ui";
import { VerifyRecords } from "@/components/workbench";

export default function MerchantRecords() {
  const { data, loading } = usePageData(() => api<Parameters<typeof VerifyRecords>[0]["rows"]>("/verify/records?as=merchant"));
  if (loading && !data) return <Loading />;
  return <VerifyRecords rows={data ?? []} />;
}
