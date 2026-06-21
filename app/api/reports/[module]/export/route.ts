import { NextResponse } from "next/server";
import { prisma, getAcademyId } from "@/lib/db";
import { getSessionUser } from "@/lib/rbac";
import { canEffective } from "@/lib/permissions-store";
import { serialize, type Sheet } from "@/lib/io/serialize";
import { paiseToRupees, monthKey, oversFromBalls } from "@/lib/utils";
import type { Action, ModuleKey } from "@/lib/permissions";

export const runtime = "nodejs";

async function buildSheet(academyId: string, module: string): Promise<Sheet | null> {
  switch (module) {
    case "players": {
      const players = await prisma.player.findMany({ where: { academyId }, orderBy: { registrationNo: "asc" } });
      return {
        headers: ["Reg No", "First Name", "Last Name", "Category", "Role", "Batting", "Bowling", "Status", "Fitness", "Parent Phone"],
        rows: players.map((p) => [p.registrationNo, p.firstName, p.lastName, p.category ?? "", p.playingRole, p.battingStyle, p.bowlingStyle, p.status, p.fitnessScore, p.parentPhone ?? ""]),
      };
    }
    case "fees": {
      const inv = await prisma.feeInvoice.findMany({ where: { academyId }, include: { player: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } });
      return {
        headers: ["Invoice", "Player", "Total (₹)", "Paid (₹)", "Status", "Due Date"],
        rows: inv.map((i) => [i.invoiceNo, `${i.player.firstName} ${i.player.lastName}`, paiseToRupees(i.totalMinor), paiseToRupees(i.paidMinor), i.status, i.dueDate.toISOString().slice(0, 10)]),
      };
    }
    case "payments": {
      const pay = await prisma.payment.findMany({ where: { academyId }, include: { player: { select: { firstName: true, lastName: true } } }, orderBy: { createdAt: "desc" } });
      return {
        headers: ["Date", "Player", "Amount (₹)", "Method", "Status", "Ref"],
        rows: pay.map((p) => [p.createdAt.toISOString().slice(0, 10), p.player ? `${p.player.firstName} ${p.player.lastName}` : p.payerName ?? "", paiseToRupees(p.amountMinor), p.method, p.status, p.ref ?? ""]),
      };
    }
    case "rankings": {
      const scores = await prisma.rankingScore.findMany({ where: { academyId, period: "MONTHLY", periodKey: monthKey(), category: "OVERALL" }, include: { player: { select: { firstName: true, lastName: true, category: true } } }, orderBy: { rank: "asc" } });
      return {
        headers: ["Rank", "Player", "Category", "Score"],
        rows: scores.map((s) => [s.rank ?? "", `${s.player.firstName} ${s.player.lastName}`, s.player.category ?? "", Math.round(s.score)]),
      };
    }
    case "attendance": {
      const sessions = await prisma.attendanceSession.findMany({ where: { academyId }, include: { records: true }, orderBy: { date: "desc" } });
      return {
        headers: ["Date", "Total", "Present", "Absent", "Late", "%"],
        rows: sessions.map((s) => {
          const present = s.records.filter((r) => r.status === "PRESENT").length;
          const late = s.records.filter((r) => r.status === "LATE").length;
          const absent = s.records.filter((r) => r.status === "ABSENT").length;
          const pct = s.records.length ? Math.round(((present + late) / s.records.length) * 100) : 0;
          return [s.date.toISOString().slice(0, 10), s.records.length, present, absent, late, `${pct}%`];
        }),
      };
    }
    case "matches": {
      const matches = await prisma.match.findMany({ where: { academyId }, include: { homeTeam: { select: { name: true } } }, orderBy: { scheduledAt: "desc" } });
      return {
        headers: ["Title", "Type", "Status", "Result", "Date"],
        rows: matches.map((m) => [m.title, m.matchType, m.status, m.resultText ?? "", m.scheduledAt?.toISOString().slice(0, 10) ?? ""]),
      };
    }
    default:
      return null;
  }
}

export async function GET(request: Request, { params }: { params: Promise<{ module: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const { module } = await params;

  const allowed = await canEffective(user.academyId, user.role, module as ModuleKey, "export" as Action);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const academyId = await getAcademyId();
  const sheet = await buildSheet(academyId, module);
  if (!sheet) return NextResponse.json({ error: "Unknown report" }, { status: 404 });

  const format = new URL(request.url).searchParams.get("format") === "csv" ? "csv" : "xlsx";
  const { buffer, contentType, ext } = serialize(format, sheet, module);

  return new NextResponse(new Uint8Array(buffer), {
    headers: {
      "Content-Type": contentType,
      "Content-Disposition": `attachment; filename="${module}-${monthKey()}.${ext}"`,
    },
  });
}
