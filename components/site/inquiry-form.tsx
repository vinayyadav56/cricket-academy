"use client";

import { useActionState } from "react";
import { submitInquiry } from "@/lib/actions/public";
import { Field, Input, Textarea, SubmitButton, FormError } from "@/components/form";
import type { FormState } from "@/lib/form";

export function InquiryForm() {
  const [state, formAction] = useActionState(submitInquiry, {} as FormState);

  if (state?.ok) {
    return <div className="rounded-xl bg-emerald-50 p-6 text-center text-emerald-700 dark:bg-emerald-900/30">{state.message}</div>;
  }

  return (
    <form action={formAction} className="space-y-4">
      <FormError error={state?.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Name" name="name" required><Input name="name" required /></Field>
        <Field label="Phone" name="phone" required><Input name="phone" required /></Field>
        <Field label="Email" name="email"><Input type="email" name="email" /></Field>
        <Field label="Subject" name="subject"><Input name="subject" /></Field>
      </div>
      <Field label="Message" name="message" required><Textarea name="message" required /></Field>
      <SubmitButton>Send Message</SubmitButton>
    </form>
  );
}
