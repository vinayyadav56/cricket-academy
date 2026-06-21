import { prisma } from "@/lib/db";
import { requireRole, getPlayerId } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, StatusBadge, StatCard } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "My Attendance" };

export default async function PlayerAttendancePage() {
  const user = await requireRole("PLAYER", "SUPER_ADMIN");
  const playerId = await getPlayerId(user.id);
  const records = playerId
    ? await prisma.attendanceRecord.findMany({ where: { playerId }, include: { session: { select: { date: true, note: true } } }, orderBy: { session: { date: "desc" } } })
    : [];
  const present = records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
  const pct = records.length ? Math.round((present / records.length) * 100) : 0;

  return (
    <div>
      <PageHeader title="My Attendance" />
      <div className="mb-6 grid grid-cols-3 gap-4">
        <StatCard label="Sessions" value={records.length} />
        <StatCard label="Present" value={present} />
        <StatCard label="Attendance" value={`${pct}%`} />
      </div>
      {records.length === 0 ? (
        <EmptyState title="No attendance records yet" />
      ) : (
        <Table>
          <THead><TR><TH>Date</TH><TH>Session</TH><TH>Status</TH></TR></THead>
          <tbody>
            {records.map((r) => (
              <TR key={r.id}><TD>{formatDate(r.session.date)}</TD><TD>{r.session.note ?? "Practice"}</TD><TD><StatusBadge status={r.status} /></TD></TR>
            ))}
          </tbody>
        </Table>
      )}
    </div>
  );
}
