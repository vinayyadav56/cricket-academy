import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateMonthlyInvoices, sendFeeReminders } from "@/lib/fees/jobs";
import { generateMonthlyAwards } from "@/lib/awards/monthly";
import { prevMonthKey } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Single daily cron (Vercel Hobby allows daily granularity). Always sends fee
 * reminders; on the 1st of the month it also generates invoices and finalizes
 * the previous month's awards. Protected by CRON_SECRET / Vercel's cron header.
 */
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const isVercelCron = request.headers.get("x-vercel-cron") != null;
  if (!isVercelCron && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const today = new Date();
  const firstOfMonth = today.getDate() === 1 || new URL(request.url).searchParams.get("force") === "1";
  const periodKey = prevMonthKey(today);
  const academies = await prisma.academy.findMany({ select: { id: true } });

  const summary: Record<string, { reminders: number; invoices?: number; awards?: number }> = {};
  for (const a of academies) {
    const reminders = await sendFeeReminders(a.id);
    summary[a.id] = { reminders };
    if (firstOfMonth) {
      summary[a.id].invoices = await generateMonthlyInvoices(a.id);
      summary[a.id].awards = await generateMonthlyAwards(a.id, periodKey);
    }
  }
  return NextResponse.json({ ok: true, firstOfMonth, summary });
}
