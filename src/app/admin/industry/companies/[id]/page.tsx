import { notFound } from "next/navigation";
import { adminGetCompany, adminRegions } from "@/server/services/industry";
import { CompanyEditor } from "@/components/admin/industry-editor";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  return { title: (await params).id === "new" ? "新增企业" : "编辑企业" };
}

export default async function AdminCompanyEdit({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const isNew = id === "new";
  const [company, regions] = await Promise.all([isNew ? Promise.resolve(null) : adminGetCompany(Number(id) || 0), adminRegions()]);
  if (!isNew && !company) notFound();
  return (
    <div className="max-w-4xl">
      <CompanyEditor company={company} regions={regions} />
    </div>
  );
}
