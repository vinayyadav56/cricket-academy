import Link from "next/link";
import { Download } from "lucide-react";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Card, StatCard, SectionTitle } from "@/components/ui";
import { formatMoney, monthKey } from "@/lib/utils";

export const metadata = { title: "Reports" };

const REPORTS = [
  { module: "players", label: "Players Roster" },
  { module: "fees", label: "Fee Invoices" },
  { module: "payments", label: "Payments Ledger" },
  { module: "rankings", label: "Rankings (this month)" },
  { module: "attendance", label: "Attendance Summary" },
  { module: "matches", label: "Matches" },
];

export default async function ReportsPage() {
  await requirePermission("reports", "view");
  const academyId = await getAcademyId();

  const monthStart = new Date(); monthStart.setDate(1); monthStart.setHours(0, 0, 0, 0);
  const [players, revenue, pending, matches] = await Promise.all([
    prisma.player.count({ where: { academyId, status: "ACTIVE" } }),
    prisma.payment.aggregate({ where: { academyId, status: "PAID", createdAt: { gte: monthStart } }, _sum: { amountMinor: true } }),
    prisma.feeInvoice.aggregate({ where: { academyId, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } }, _sum: { totalMinor: true, paidMinor: true } }),
    prisma.match.count({ where: { academyId, status: "COMPLETED" } }),
  ]);
  const due = (pending._sum.totalMinor ?? 0) - (pending._sum.paidMinor ?? 0);

  return (
    <div>
      <PageHeader title="Reports & Analytics" subtitle={`Snapshot · ${monthKey()}`} />
      <div className="mb-8 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active Players" value={players} />
        <StatCard label="Revenue (Month)" value={formatMoney(revenue._sum.amountMinor ?? 0)} />
        <StatCard label="Fees Outstanding" value={formatMoney(due)} />
        <StatCard label="Matches Played" value={matches} />
      </div>

      <SectionTitle>Export Data</SectionTitle>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {REPORTS.map((r) => (
          <Card key={r.module}>
            <p className="font-medium">{r.label}</p>
            <div className="mt-3 flex gap-2">
              <Link href={`/api/reports/${r.module}/export?format=xlsx`} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-medium text-primary-fg"><Download size={14} /> Excel</Link>
              <Link href={`/api/reports/${r.module}/export?format=csv`} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium hover:bg-surface-2"><Download size={14} /> CSV</Link>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}
