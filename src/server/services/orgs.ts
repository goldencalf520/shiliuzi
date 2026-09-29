import "server-only";
import { and, desc, eq } from "drizzle-orm";
import { getDb, schema as s } from "../db";
import { assert } from "../errors";
import type { BankInfo, OrgLicense } from "@/shared/types";

export async function myOrgs(userId: number) {
  const db = await getDb();
  return db.select().from(s.organizations).where(eq(s.organizations.ownerId, userId)).orderBy(desc(s.organizations.createdAt));
}

export interface OrgApplyInput {
  type: "merchant" | "organizer";
  kind: "individual" | "company" | "brand";
  name: string;
  category: string;
  address: string;
  contactName: string;
  contactPhone: string;
  licenses: OrgLicense[];
  bank: BankInfo;
}

export async function applyOrg(userId: number, input: OrgApplyInput) {
  const db = await getDb();
  assert(input.name.trim().length >= 2, 400, "请填写店铺/主体名称");
  assert(input.contactName.trim(), 400, "请填写联系人");
  assert(/^1\d{10}$/.test(input.contactPhone), 400, "联系手机号格式不正确");
  assert(input.licenses.length >= 1, 400, "请上传资质材料");
  assert(input.bank.bank.trim() && input.bank.account.trim(), 400, "请填写结算账户");
  const [existing] = await db
    .select()
    .from(s.organizations)
    .where(and(eq(s.organizations.ownerId, userId), eq(s.organizations.type, input.type)));
  const values = {
    kind: input.kind,
    name: input.name.trim(),
    category: input.category.trim(),
    address: input.address.trim(),
    contactName: input.contactName.trim(),
    contactPhone: input.contactPhone,
    licenses: input.licenses,
    bank: input.bank,
    status: "pending",
    rejectReason: null,
  };
  if (existing) {
    assert(existing.status === "rejected", 400, existing.status === "pending" ? "入驻申请审核中，请耐心等待" : "您已完成入驻");
    const [u] = await db.update(s.organizations).set({ ...values, createdAt: new Date() }).where(eq(s.organizations.id, existing.id)).returning();
    return u;
  }
  const [c] = await db.insert(s.organizations).values({ ...values, ownerId: userId, type: input.type }).returning();
  return c;
}
