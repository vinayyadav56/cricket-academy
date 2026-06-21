import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { sendFeeReminders } from "@/lib/fees/jobs";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const isVercelCron = request.headers.get("x-vercel-cron") != null;
  if (!isVercelCron && auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const academies = await prisma.academy.findMany({ select: { id: true } });
  const results: Record<string, number> = {};
  for (const a of academies) results[a.id] = await sendFeeReminders(a.id);
  return NextResponse.json({ ok: true, results });
}
