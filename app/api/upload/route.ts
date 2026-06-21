import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/rbac";
import { getAcademyId, prisma } from "@/lib/db";
import { storage } from "@/lib/storage";

export const runtime = "nodejs";

const ALLOWED = ["image/png", "image/jpeg", "image/webp", "image/gif", "image/svg+xml", "application/pdf"];

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const form = await request.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return NextResponse.json({ error: "No file" }, { status: 400 });
  if (!ALLOWED.includes(file.type)) return NextResponse.json({ error: "Unsupported file type" }, { status: 415 });
  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "File too large (max 8MB)" }, { status: 413 });

  const academyId = await getAcademyId();
  const buffer = Buffer.from(await file.arrayBuffer());
  const stored = await storage.put({ buffer, filename: file.name, contentType: file.type });

  const media = await prisma.media.create({
    data: {
      academyId,
      url: stored.url,
      provider: stored.provider,
      kind: stored.kind,
      bytes: stored.bytes,
      uploadedById: user.id,
    },
  });

  return NextResponse.json({ id: media.id, url: media.url, kind: media.kind });
}
