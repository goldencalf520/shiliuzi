import { adminRegions } from "@/server/services/industry";
import { RegionEditor } from "@/components/admin/industry-editor";

export const metadata = { title: "产业地区" };

export default async function AdminRegions({ searchParams }: { searchParams: Promise<{ id?: string }> }) {
  const [regions, sp] = await Promise.all([adminRegions(), searchParams]);
  return (
    <div>
      <p className="mb-4 text-xs text-muted">省份与重点市区的统计数字（重点企业、核心企业、园区数量）为展示口径，修改后网站立即生效。</p>
      <RegionEditor regions={regions} initialId={Number(sp.id) || undefined} />
    </div>
  );
}
