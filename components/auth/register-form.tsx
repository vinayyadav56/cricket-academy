"use client";

import { useActionState } from "react";
import Link from "next/link";
import { registerParent } from "@/lib/actions/auth";
import { Field, Input, SubmitButton, FormError } from "@/components/form";
import type { FormState } from "@/lib/form";

export function RegisterForm() {
  const [state, formAction] = useActionState(registerParent, {} as FormState);
  return (
    <div className="w-full max-w-sm">
      <form action={formAction} className="space-y-4">
        <FormError error={state?.error} />
        <Field label="Full Name" name="name" required><Input name="name" required autoComplete="name" /></Field>
        <Field label="Mobile Number" name="phone" required><Input name="phone" required autoComplete="tel" placeholder="+91…" /></Field>
        <Field label="Email" name="email" required><Input type="email" name="email" required autoComplete="email" /></Field>
        <Field label="Password" name="password" required hint="At least 6 characters"><Input type="password" name="password" required autoComplete="new-password" /></Field>
        <SubmitButton className="w-full">Create Account</SubmitButton>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Already have an account? <Link href="/login" className="font-medium text-primary">Sign in</Link>
      </p>
    </div>
  );
}
