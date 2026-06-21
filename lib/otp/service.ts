import bcrypt from "bcryptjs";
import { prisma, getAcademyId } from "@/lib/db";
import { otpProvider, isDummyOtp } from "@/lib/otp";

const TTL_MIN = 10;
const MAX_ATTEMPTS = 5;

type Purpose = "CHILD_LINK" | "PARENT_REGISTER";

function randomCode(): string {
  // 6-digit numeric (avoids Math.random determinism concerns — fine in a server action).
  return String(Math.floor(100000 + Math.random() * 900000));
}

async function dummyCode(academyId: string): Promise<string> {
  const setting = await prisma.setting.findUnique({ where: { academyId_key: { academyId, key: "otp.dummyCode" } } });
  return setting?.value?.trim() || "123456";
}

/**
 * Generate + store a hashed OTP for (phone, purpose) and deliver it via the
 * configured provider. Returns the code only when the dummy provider is active
 * (so the demo UI can show it). Real providers never expose the code.
 */
export async function requestOtp(phone: string, purpose: Purpose): Promise<{ devCode?: string }> {
  const academyId = await getAcademyId();
  const code = isDummyOtp ? await dummyCode(academyId) : randomCode();
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + TTL_MIN * 60_000);

  // Invalidate older pending tokens for this phone+purpose.
  await prisma.otpToken.updateMany({
    where: { phone, purpose, consumedAt: null },
    data: { consumedAt: new Date() },
  });
  await prisma.otpToken.create({ data: { academyId, phone, purpose, codeHash, expiresAt } });
  await otpProvider.send(phone, code, purpose);

  return { devCode: isDummyOtp ? code : undefined };
}

/** Verify an OTP code; marks it consumed on success. */
export async function verifyOtp(phone: string, code: string, purpose: Purpose): Promise<boolean> {
  const token = await prisma.otpToken.findFirst({
    where: { phone, purpose, consumedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!token) return false;
  if (token.attempts >= MAX_ATTEMPTS) return false;

  await prisma.otpToken.update({ where: { id: token.id }, data: { attempts: { increment: 1 } } });
  const ok = await bcrypt.compare(code.trim(), token.codeHash);
  if (ok) await prisma.otpToken.update({ where: { id: token.id }, data: { consumedAt: new Date() } });
  return ok;
}
