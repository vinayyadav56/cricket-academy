import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateMonthlyInvoices } from "@/lib/fees/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const isVercelCron = request.headers.get("x-vercel-cron") != null;
  if (!isVercelCron && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  if (new Date().getDate() !== 1 && !force) {
    return NextResponse.json({ skipped: true, reason: "Not the 1st of the month" });
  }

  const academies = await prisma.academy.findMany({ select: { id: true } });
  const results: Record<string, number> = {};
  for (const a of academies) results[a.id] = await generateMonthlyInvoices(a.id);
  return NextResponse.json({ ok: true, results });
}
