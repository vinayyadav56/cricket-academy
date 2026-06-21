import { NextResponse } from "next/server";
import { prisma, getAcademyId } from "@/lib/db";
import { getSessionUser, childPlayerIds, getPlayerId } from "@/lib/rbac";
import { canEffective } from "@/lib/permissions-store";
import { renderInvoicePdf } from "@/lib/pdf/invoice";
import { formatDate } from "@/lib/utils";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  const academyId = await getAcademyId();
  const { id } = await params;

  const inv = await prisma.feeInvoice.findFirst({
    where: { id, academyId },
    include: { player: { select: { firstName: true, lastName: true, registrationNo: true } }, lines: true },
  });
  if (!inv) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Authorization: admins/staff with fees view, or the owning player/parent.
  let allowed = await canEffective(user.academyId, user.role, "fees", "view");
  if (!allowed && user.role === "PLAYER") allowed = (await getPlayerId(user.id)) === inv.playerId;
  if (!allowed && user.role === "PARENT") allowed = (await childPlayerIds(user.id)).includes(inv.playerId);
  if (!allowed) return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const academy = await prisma.academy.findUnique({ where: { id: academyId }, select: { name: true } });

  const buffer = await renderInvoicePdf({
    academyName: academy?.name ?? "Cricket Academy",
    invoiceNo: inv.invoiceNo,
    playerName: `${inv.player.firstName} ${inv.player.lastName}`,
    registrationNo: inv.player.registrationNo,
    issueDate: formatDate(inv.issueDate),
    dueDate: formatDate(inv.dueDate),
    status: inv.status,
    lines: inv.lines.map((l) => ({ description: l.description, qty: l.qty, unitMinor: l.unitPriceMinor, totalMinor: l.lineTotalMinor })),
    subtotalMinor: inv.subtotalMinor,
    discountMinor: inv.discountMinor,
    taxMinor: inv.taxMinor,
    totalMinor: inv.totalMinor,
    paidMinor: inv.paidMinor,
  });

  return new NextResponse(new Uint8Array(buffer), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `inline; filename="${inv.invoiceNo}.pdf"` },
  });
}
