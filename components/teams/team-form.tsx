"use client";

import { useActionState } from "react";
import { Field, Input, Select, FormGrid, SubmitButton, FormError } from "@/components/form";
import { AGE_CATEGORIES } from "@/lib/enums";
import type { FormState } from "@/lib/form";

export function TeamForm({
  action,
  team,
  coaches,
  submitLabel = "Save",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  team?: { name: string; ageGroup: string | null; coachId: string | null };
  coaches: { id: string; name: string }[];
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);

  return (
    <form action={formAction} className="space-y-5">
      <FormError error={state?.error} />
      <FormGrid>
        <Field label="Team Name" name="name" required><Input name="name" defaultValue={team?.name} required /></Field>
        <Field label="Age Group" name="ageGroup">
          <Select name="ageGroup" defaultValue={team?.ageGroup ?? ""} options={[{ value: "", label: "—" }, ...AGE_CATEGORIES.map((c) => ({ value: c, label: c }))]} />
        </Field>
        <Field label="Coach" name="coachId" className="sm:col-span-2">
          <Select name="coachId" defaultValue={team?.coachId ?? ""} options={[{ value: "", label: "Unassigned" }, ...coaches.map((c) => ({ value: c.id, label: c.name }))]} />
        </Field>
      </FormGrid>
      <div className="flex justify-end"><SubmitButton>{submitLabel}</SubmitButton></div>
    </form>
  );
}
