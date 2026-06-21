"use server";

import bcrypt from "bcryptjs";
import { redirect } from "next/navigation";
import { signOut, signIn } from "@/lib/auth";
import { prisma, getAcademyId } from "@/lib/db";
import { assertValid, registerParentSchema } from "@/lib/schemas";
import { audit } from "@/lib/audit";
import { formError, type FormState } from "@/lib/form";

export async function signOutAction() {
  // Clear the session, then redirect via Next (relative path → resolves against
  // the current origin; avoids NextAuth's URL builder falling back to localhost).
  await signOut({ redirect: false });
  redirect("/login");
}

/** Public parent self-registration → creates a PARENT user + profile, signs in. */
export async function registerParent(_prev: FormState, formData: FormData): Promise<FormState> {
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(registerParentSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }

  const email = v.email.toLowerCase();
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return formError("An account with this email already exists. Please sign in.");

  const passwordHash = await bcrypt.hash(v.password, 10);
  const user = await prisma.user.create({
    data: { academyId, email, name: v.name, phone: v.phone, role: "PARENT", passwordHash },
  });
  await prisma.parent.create({ data: { academyId, userId: user.id, phone: v.phone } });
  await audit({ academyId, actorId: user.id, action: "register", entity: "Parent", entityId: user.id, detail: v.name });

  try {
    await signIn("credentials", { email, password: v.password, redirect: false });
  } catch {
    redirect("/login");
  }
  redirect("/parent");
}
