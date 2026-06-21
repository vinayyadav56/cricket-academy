import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, SectionTitle, Table, THead, TH, TR, TD, EmptyState, Badge } from "@/components/ui";
import { SubmitButton } from "@/components/form";
import { DeleteButton } from "@/components/delete-button";
import { createScholarship, deleteScholarship } from "@/lib/actions/scholarships";
import { formatMoney } from "@/lib/utils";

export const metadata = { title: "Discounts & Scholarships" };

export default async function ScholarshipsPage() {
  await requirePermission("scholarships", "view");
  const academyId = await getAcademyId();
  const [items, players] = await Promise.all([
    prisma.scholarship.findMany({ where: { academyId }, include: { player: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } }),
    prisma.player.findMany({ where: { academyId, status: { in: ["ACTIVE", "TRIAL"] } }, select: { id: true, firstName: true, lastName: true, registrationNo: true }, orderBy: { firstName: "asc" } }),
  ]);

  return (
    <div>
      <PageHeader title="Discounts & Scholarships" subtitle="Applied automatically when invoices are generated" />
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          {items.length === 0 ? <EmptyState title="No scholarships yet" /> : (
            <Table>
              <THead><TR><TH>Player</TH><TH>Type</TH><TH>Discount</TH><TH>Reason</TH><TH></TH></TR></THead>
              <tbody>
                {items.map((s) => (
                  <TR key={s.id}>
                    <TD className="font-medium">{s.player.firstName} {s.player.lastName}</TD>
                    <TD><Badge tone="purple">{s.type.replace(/_/g, " ")}</Badge></TD>
                    <TD>{s.kind === "PERCENT" ? `${s.value}%` : formatMoney(s.value)}</TD>
                    <TD className="text-sm text-muted">{s.reason ?? "—"}</TD>
                    <TD><DeleteButton action={deleteScholarship.bind(null, s.id)} iconOnly /></TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </div>
        <Card>
          <SectionTitle>New Scholarship / Discount</SectionTitle>
          <form action={createScholarship} className="space-y-3">
            <div><label className="lbl">Player</label>
              <select name="playerId" required className="field">
                <option value="">Select player…</option>
                {players.map((p) => <option key={p.id} value={p.id}>{p.firstName} {p.lastName} ({p.registrationNo})</option>)}
              </select>
            </div>
            <div><label className="lbl">Type</label><select name="type" className="field"><option value="MERIT">Merit Based</option><option value="FINANCIAL">Financial Assistance</option><option value="COACH_RECOMMENDATION">Coach Recommendation</option></select></div>
            <div className="grid grid-cols-2 gap-2">
              <div><label className="lbl">Kind</label><select name="kind" className="field"><option value="PERCENT">Percent %</option><option value="FIXED">Fixed ₹</option></select></div>
              <div><label className="lbl">Value</label><input type="number" name="value" required className="field" placeholder="10 or 1000" /></div>
            </div>
            <div><label className="lbl">Reason</label><input name="reason" className="field" /></div>
            <SubmitButton>Add</SubmitButton>
          </form>
        </Card>
      </div>
    </div>
  );
}
