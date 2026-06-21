"use server";

import { signIn } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { homeForRole } from "@/lib/rbac";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/form";

export async function loginAction(_prev: FormState, formData: FormData): Promise<FormState> {
  const email = String(formData.get("email") ?? "").toLowerCase().trim();
  const password = String(formData.get("password") ?? "");
  if (!email || !password) return { ok: false, error: "Email and password are required" };

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch {
    return { ok: false, error: "Invalid email or password" };
  }

  const user = await prisma.user.findUnique({ where: { email }, select: { role: true } });
  redirect(user ? homeForRole(user.role) : "/");
}
