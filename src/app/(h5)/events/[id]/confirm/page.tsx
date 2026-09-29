import { notFound, redirect } from "next/navigation";
import { inArray, and, eq } from "drizzle-orm";
import { pageUser } from "@/server/auth";
import { getDb, schema as s } from "@/server/db";
import { getEventDetail } from "@/server/services/events";
import { listCoupons } from "@/server/services/users";
import { NavBar } from "@/components/client";
import { ConfirmOrderForm } from "@/components/booking";
import { describeRefund } from "@/shared/event";
import { ageAt } from "@/shared/idcard";

export const metadata = { title: "确认订单" };

export default async function ConfirmPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tt?: string; p?: string; agreed?: string; qty?: string }> }) {
  const id = Number((await params).id);
  const sp = await searchParams;
  const user = await pageUser(`/events/${id}/confirm?tt=${sp.tt}&p=${sp.p ?? ""}&agreed=${sp.agreed ?? ""}`);
  const d = await getEventDetail(id);
  const tt = d?.types.find((t) => t.id === Number(sp.tt));
  if (!d || !tt) notFound();
  const ids = (sp.p ?? "").split(",").map(Number).filter((n) => Number.isInteger(n) && n > 0);
  const db = await getDb();
  const people = ids.length ? await db.select().from(s.participants).where(and(eq(s.participants.userId, user.id), inArray(s.participants.id, ids))) : [];
  const needPeople = d.event.realnameMode === "idcard" || d.event.realnameMode === "face" || tt.mode === "team";
  if (needPeople && people.length === 0) redirect(`/events/${id}/participants?tt=${tt.id}&agreed=${sp.agreed ?? ""}`);
  const coupons = await listCoupons(user.id, { usable: true, scope: "event" });
  const at = d.event.startAt ?? new Date();
  return (
    <div className="pb-28">
      <NavBar title="确认订单" />
      <ConfirmOrderForm
        event={{ id: d.event.id, title: d.event.title, cover: d.event.cover, startAt: d.event.startAt?.toISOString() ?? null, endAt: d.event.endAt?.toISOString() ?? null, venue: `${d.event.city?.replace("市", "") ?? ""} · ${d.event.venue ?? ""}` }}
        tt={{
          id: tt.id,
          name: tt.name,
          kind: tt.kind,
          mode: tt.mode,
          price: tt.price,
          stock: tt.stock,
          needQualification: tt.needQualification,
          qualificationReq: tt.qualificationReq,
          agreementEnabled: tt.agreementEnabled,
          extraFields: tt.extraFields,
          refundLines: describeRefund(tt.refundRule),
          refundRule: tt.refundRule,
          regEnd: d.event.regEndAt?.toISOString() ?? null,
        }}
        agreed={sp.agreed === "1"}
        people={people.map((p) => ({ id: p.id, name: p.name, idNoMasked: p.idNoMasked, age: ageAt(p.birthDate, at), gender: p.gender, relation: p.relation }))}
        coupons={coupons.map((c) => ({ id: c.id, title: c.title, amount: c.amount, minSpend: c.minSpend, expireAt: c.expireAt.toISOString() }))}
        buyer={{ name: user.realName || user.nickname, phone: user.phone }}
      />
    </div>
  );
}
