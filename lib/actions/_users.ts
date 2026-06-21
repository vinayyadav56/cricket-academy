import "server-only";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";

export const DEFAULT_STAFF_PASSWORD = "Welcome@123";

/** Create a login user for a staff/parent role. Throws if the email is taken. */
export async function ensureRoleUser(opts: {
  academyId: string;
  name: string;
  email: string;
  role: "COACH" | "PARENT" | "EMPLOYEE" | "PLAYER";
  password?: string;
}) {
  const email = opts.email.toLowerCase().trim();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) throw new Error("A user with this email already exists");
  const passwordHash = await bcrypt.hash(opts.password || DEFAULT_STAFF_PASSWORD, 10);
  return prisma.user.create({
    data: { academyId: opts.academyId, name: opts.name, email, role: opts.role, passwordHash },
  });
}
