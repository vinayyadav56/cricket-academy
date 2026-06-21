"use client";

import { useActionState } from "react";
import { registerForEvent } from "@/lib/actions/public";
import { Field, Input, Textarea, SubmitButton, FormError } from "@/components/form";
import type { FormState } from "@/lib/form";

export function EventRegisterForm({ eventId }: { eventId: string }) {
  const [state, formAction] = useActionState(registerForEvent, {} as FormState);

  if (state?.ok) {
    return <div className="rounded-xl bg-emerald-50 p-6 text-center text-emerald-700 dark:bg-emerald-900/30">{state.message}</div>;
  }

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="eventId" value={eventId} />
      <FormError error={state?.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Full Name" name="name" required><Input name="name" required /></Field>
        <Field label="Phone" name="phone" required><Input name="phone" required /></Field>
        <Field label="Email" name="email"><Input type="email" name="email" /></Field>
        <Field label="Age" name="age"><Input type="number" name="age" /></Field>
      </div>
      <Field label="Message (optional)" name="message"><Textarea name="message" rows={2} /></Field>
      <SubmitButton>Register Now</SubmitButton>
    </form>
  );
}
