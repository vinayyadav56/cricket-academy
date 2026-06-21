"use client";

import { useActionState } from "react";
import { Field, Input, Textarea, Select, FormGrid, SubmitButton, FormError } from "@/components/form";
import { createPackage } from "@/lib/actions/packages";
import { BILLING_CYCLES, BILLING_CYCLE_LABELS } from "@/lib/enums";
import type { FormState } from "@/lib/form";

export function PackageForm() {
  const [state, formAction] = useActionState(createPackage, {} as FormState);
  return (
    <form action={formAction} className="space-y-4">
      <FormError error={state?.error} />
      {state?.ok && <p className="text-sm text-emerald-600">{state.message}</p>}
      <FormGrid>
        <Field label="Package Name" name="name" required><Input name="name" required placeholder="Monthly Plan" /></Field>
        <Field label="Price (₹)" name="price" required><Input type="number" name="price" required /></Field>
        <Field label="Billing Cycle" name="billingCycle"><Select name="billingCycle" options={BILLING_CYCLES.map((c) => ({ value: c, label: BILLING_CYCLE_LABELS[c] }))} /></Field>
        <Field label="Duration (days)" name="durationDays"><Input type="number" name="durationDays" defaultValue={30} /></Field>
        <Field label="Description" name="description" className="sm:col-span-2"><Textarea name="description" rows={2} /></Field>
      </FormGrid>
      <SubmitButton>Add Package</SubmitButton>
    </form>
  );
}
