import { pageOrg } from "@/server/auth";
import { listVerifications } from "@/server/services/tickets";
import { NavBar } from "@/components/client";
import { VerifyRecords } from "@/components/verify-records";

export const metadata = { title: "核销记录" };

export default async function MerchantVerifyRecords() {
  const { org } = await pageOrg("merchant", "/merchant/verify/records");
  const rows = await listVerifications([org.id], 100);
  return (
    <div className="pb-8">
      <NavBar title="核销记录" />
      <VerifyRecords rows={rows} />
    </div>
  );
}
