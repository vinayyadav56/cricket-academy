import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { generateMonthlyAwards } from "@/lib/awards/monthly";
import { prevMonthKey } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Vercel Cron entrypoint. Runs daily (Hobby tier = daily granularity); only
 * acts on the 1st of the month, finalizing the previous month's awards.
 * Protected by CRON_SECRET (Authorization: Bearer …) or Vercel's cron header.
 */
export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const isVercelCron = request.headers.get("x-vercel-cron") != null;
  if (!isVercelCron && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const url = new URL(request.url);
  const force = url.searchParams.get("force") === "1";
  const today = new Date();
  if (today.getDate() !== 1 && !force) {
    return NextResponse.json({ skipped: true, reason: "Not the 1st of the month" });
  }

  const periodKey = prevMonthKey(today);
  const academies = await prisma.academy.findMany({ select: { id: true } });
  const results: Record<string, number> = {};
  for (const a of academies) {
    results[a.id] = await generateMonthlyAwards(a.id, periodKey);
  }

  return NextResponse.json({ ok: true, periodKey, results });
}
