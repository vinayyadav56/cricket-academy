import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = prisma;

/**
 * The platform is single-tenant in v1 but tenant-ready: every domain row carries
 * academyId. This resolves the one academy so queries can scope to it. The first
 * academy created by the seed is the active one.
 */
let cachedAcademyId: string | null = null;
export async function getAcademyId(): Promise<string> {
  if (cachedAcademyId) return cachedAcademyId;
  const academy = await prisma.academy.findFirst({ select: { id: true } });
  if (!academy) throw new Error("No academy found — run `npm run db:seed`.");
  cachedAcademyId = academy.id;
  return academy.id;
}
