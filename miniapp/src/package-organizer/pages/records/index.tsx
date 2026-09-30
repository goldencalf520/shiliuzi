import { api } from "@/lib/api";
import { usePageData } from "@/lib/hooks";
import { Loading } from "@/components/ui";
import { VerifyRecords } from "@/components/workbench";

export default function OrganizerRecords() {
  const { data, loading } = usePageData(() => api<Parameters<typeof VerifyRecords>[0]["rows"]>("/verify/records?as=organizer"));
  if (loading && !data) return <Loading />;
  return <VerifyRecords rows={data ?? []} />;
}
