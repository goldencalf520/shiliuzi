import { pageOrg } from "@/server/auth";
import { NavBar } from "@/components/client";
import { Scanner } from "@/components/scanner";

export const metadata = { title: "票务核销" };

export default async function OrganizerVerifyPage() {
  const { user } = await pageOrg("organizer", "/organizer/verify");
  return (
    <div className="min-h-dvh bg-gradient-to-b from-sky-50 to-page">
      <NavBar title="票务扫码核销" tone="blue" />
      <Scanner as="organizer" operator={user.nickname} recordsHref="/organizer/verify/records" />
    </div>
  );
}
