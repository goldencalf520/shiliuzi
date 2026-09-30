import type { Metadata } from "next";
import { pageAdmin } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { eq } from "drizzle-orm";
import { AdminShell } from "@/components/admin/shell";

export const metadata: Metadata = { title: { default: "平台管理后台", template: "%s · 石榴籽管理后台" } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await pageAdmin("/admin");
  const db = await getDb();
  const [pendingEvents, pendingOrgs, refunding, pendingDemands] = await Promise.all([
    db.$count(s.events, eq(s.events.status, "pending")),
    db.$count(s.organizations, eq(s.organizations.status, "pending")),
    db.$count(s.orders, eq(s.orders.status, "refunding")),
    db.$count(s.indDemands, eq(s.indDemands.status, "pending")),
  ]);
  return (
    <AdminShell user={{ nickname: user.nickname, phone: user.phone }} badges={{ events: pendingEvents, orgs: pendingOrgs, orders: refunding, demands: pendingDemands }}>
      {children}
    </AdminShell>
  );
}
