import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { PageHeader, Table, THead, TH, TR, TD, EmptyState, LinkButton, Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Attendance" };

export default async function AttendancePage() {
  await requirePermission("attendance", "view");
  const academyId = await getAcademyId();

  const sessions = await prisma.attendanceSession.findMany({
    where: { academyId },
    orderBy: { date: "desc" },
    take: 50,
    include: {
      _count: { select: { records: true } },
      records: { select: { status: true } },
    },
  });

  return (
    <div>
      <PageHeader title="Attendance" subtitle={`${sessions.length} recent sessions`} action={<LinkButton href="/admin/attendance/take">+ Take Attendance</LinkButton>} />
      {sessions.length === 0 ? (
        <EmptyState title="No attendance taken yet" action={<LinkButton href="/admin/attendance/take" size="sm">+ Take Attendance</LinkButton>} />
      ) : (
        <Table>
          <THead><TR><TH>Date</TH><TH>Players</TH><TH>Present</TH><TH>Absent</TH><TH>%</TH></TR></THead>
          <tbody>
            {sessions.map((s) => {
              const present = s.records.filter((r) => r.status === "PRESENT" || r.status === "LATE").length;
              const absent = s.records.filter((r) => r.status === "ABSENT").length;
              const pct = s.records.length ? Math.round((present / s.records.length) * 100) : 0;
              return (
                <TR key={s.id}>
                  <TD className="font-medium">{formatDate(s.date)}</TD>
                  <TD>{s._count.records}</TD>
                  <TD>{present}</TD>
                  <TD>{absent}</TD>
                  <TD><Badge tone={pct >= 80 ? "green" : pct >= 60 ? "amber" : "red"}>{pct}%</Badge></TD>
                </TR>
              );
            })}
          </tbody>
        </Table>
      )}
    </div>
  );
}
