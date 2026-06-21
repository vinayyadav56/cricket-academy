import Link from "next/link";
import { Users, Trophy, Wallet, CalendarCheck, UserCog, ClipboardList } from "lucide-react";
import { prisma, getAcademyId } from "@/lib/db";
import { requireRole } from "@/lib/rbac";
import { PageHeader, StatCard, Card, SectionTitle, Table, THead, TH, TR, TD, StatusBadge, EmptyState } from "@/components/ui";
import { formatMoney, formatDate, monthKey } from "@/lib/utils";
import { INVOICE_STATUS_LABELS } from "@/lib/enums";

export const metadata = { title: "Dashboard" };

export default async function AdminDashboard() {
  await requireRole("SUPER_ADMIN", "COACH");
  const academyId = await getAcademyId();

  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);

  const [players, coaches, teams, liveMatches, totalMatches, employees, pending, monthRevenue, recentInvoices, upcomingEvents] =
    await Promise.all([
      prisma.player.count({ where: { academyId, status: "ACTIVE" } }),
      prisma.coach.count({ where: { academyId } }),
      prisma.team.count({ where: { academyId } }),
      prisma.match.count({ where: { academyId, status: "LIVE" } }),
      prisma.match.count({ where: { academyId } }),
      prisma.employee.count({ where: { academyId } }),
      prisma.feeInvoice.aggregate({
        where: { academyId, status: { in: ["PENDING", "PARTIAL", "OVERDUE"] } },
        _sum: { totalMinor: true, paidMinor: true },
      }),
      prisma.payment.aggregate({
        where: { academyId, status: "PAID", createdAt: { gte: monthStart } },
        _sum: { amountMinor: true },
      }),
      prisma.feeInvoice.findMany({
        where: { academyId },
        orderBy: { createdAt: "desc" },
        take: 6,
        include: { player: { select: { firstName: true, lastName: true } } },
      }),
      prisma.event.findMany({
        where: { academyId, status: { in: ["UPCOMING", "OPEN"] } },
        orderBy: { startDate: "asc" },
        take: 5,
      }),
    ]);

  const pendingDue = (pending._sum.totalMinor ?? 0) - (pending._sum.paidMinor ?? 0);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle={`Academy overview · ${monthKey()}`} />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard label="Active Players" value={players} icon={<Users size={18} />} href="/admin/players" />
        <StatCard label="Coaches" value={coaches} icon={<UserCog size={18} />} href="/admin/coaches" />
        <StatCard label="Teams" value={teams} icon={<Trophy size={18} />} href="/admin/teams" />
        <StatCard label="Employees" value={employees} icon={<ClipboardList size={18} />} href="/admin/employees" />
        <StatCard label="Matches" value={totalMatches} hint={liveMatches ? `${liveMatches} live now` : undefined} icon={<Trophy size={18} />} href="/admin/matches" />
        <StatCard label="Fees Pending" value={formatMoney(pendingDue)} icon={<Wallet size={18} />} href="/admin/fees" />
        <StatCard label="Revenue (Month)" value={formatMoney(monthRevenue._sum.amountMinor ?? 0)} icon={<Wallet size={18} />} href="/admin/payments" />
        <StatCard label="Upcoming Events" value={upcomingEvents.length} icon={<CalendarCheck size={18} />} href="/admin/events" />
      </div>

      <div className="mt-8 grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <SectionTitle>Recent Invoices</SectionTitle>
          {recentInvoices.length === 0 ? (
            <EmptyState title="No invoices yet" hint="Generate fee invoices from the Fees module." />
          ) : (
            <Table>
              <THead>
                <TR>
                  <TH>Invoice</TH>
                  <TH>Player</TH>
                  <TH>Amount</TH>
                  <TH>Status</TH>
                  <TH>Due</TH>
                </TR>
              </THead>
              <tbody>
                {recentInvoices.map((inv) => (
                  <TR key={inv.id}>
                    <TD>
                      <Link href={`/admin/fees/${inv.id}`} className="font-medium text-primary">
                        {inv.invoiceNo}
                      </Link>
                    </TD>
                    <TD>{inv.player.firstName} {inv.player.lastName}</TD>
                    <TD>{formatMoney(inv.totalMinor)}</TD>
                    <TD><StatusBadge status={inv.status} map={INVOICE_STATUS_LABELS} /></TD>
                    <TD>{formatDate(inv.dueDate)}</TD>
                  </TR>
                ))}
              </tbody>
            </Table>
          )}
        </div>

        <div>
          <SectionTitle>Upcoming Events</SectionTitle>
          <Card>
            {upcomingEvents.length === 0 ? (
              <p className="text-sm text-muted">No upcoming events.</p>
            ) : (
              <ul className="space-y-3">
                {upcomingEvents.map((e) => (
                  <li key={e.id} className="flex items-start justify-between gap-2">
                    <div>
                      <Link href={`/admin/events/${e.id}`} className="font-medium hover:text-primary">
                        {e.title}
                      </Link>
                      <p className="text-xs text-muted">{formatDate(e.startDate)}</p>
                    </div>
                    <StatusBadge status={e.status} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}
