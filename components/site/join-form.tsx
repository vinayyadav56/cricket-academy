"use client";

import { useActionState } from "react";
import { submitJoinLead, submitTrialLead } from "@/lib/actions/public";
import { Field, Input, Textarea, Select, SubmitButton, FormError } from "@/components/form";
import { AGE_CATEGORIES } from "@/lib/enums";
import type { FormState } from "@/lib/form";

export function JoinForm({ variant = "join" }: { variant?: "join" | "trial" }) {
  const action = variant === "trial" ? submitTrialLead : submitJoinLead;
  const [state, formAction] = useActionState(action, {} as FormState);

  if (state?.ok) {
    return <div className="rounded-xl bg-emerald-50 p-6 text-center text-emerald-700 dark:bg-emerald-900/30">{state.message}</div>;
  }

  return (
    <form action={formAction} className="space-y-4">
      <FormError error={state?.error} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Player / Parent Name" name="name" required><Input name="name" required /></Field>
        <Field label="Mobile" name="phone" required><Input name="phone" required /></Field>
        <Field label="Email" name="email"><Input type="email" name="email" /></Field>
        <Field label="Interested Program" name="interestedProgram">
          <Select name="interestedProgram" options={[{ value: "", label: "Select…" }, ...AGE_CATEGORIES.map((c) => ({ value: c, label: c })), { value: "Personal Coaching", label: "Personal Coaching" }]} />
        </Field>
      </div>
      <Field label="Message" name="message"><Textarea name="message" rows={3} placeholder="Tell us about the player's age, experience, goals…" /></Field>
      <SubmitButton>{variant === "trial" ? "Request Free Trial" : "Submit Application"}</SubmitButton>
    </form>
  );
}
