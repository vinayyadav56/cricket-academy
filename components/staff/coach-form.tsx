"use client";

import { useActionState } from "react";
import { Field, Input, Textarea, FormGrid, SubmitButton, FormError } from "@/components/form";
import type { FormState } from "@/lib/form";

type Coach = {
  user?: { name: string; email: string };
  qualification: string | null;
  specialization: string | null;
  certifications: string | null;
  experienceYears: number | null;
  bio: string | null;
  photoUrl: string | null;
};

export function CoachForm({
  action,
  coach,
  submitLabel = "Save",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  coach?: Coach;
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  const editing = !!coach;

  return (
    <form action={formAction} className="space-y-5">
      <FormError error={state?.error} />
      {state?.ok && <p className="rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">Saved.</p>}
      <FormGrid>
        <Field label="Full Name" name="name" required><Input name="name" defaultValue={coach?.user?.name} required /></Field>
        <Field label="Email" name="email" required hint={editing ? "Email can't be changed here" : "Login email"}>
          <Input type="email" name="email" defaultValue={coach?.user?.email} required readOnly={editing} />
        </Field>
        <Field label="Specialization" name="specialization"><Input name="specialization" defaultValue={coach?.specialization ?? ""} placeholder="Batting / Fast Bowling…" /></Field>
        <Field label="Qualification" name="qualification"><Input name="qualification" defaultValue={coach?.qualification ?? ""} placeholder="Level 2 BCCI" /></Field>
        <Field label="Certifications" name="certifications"><Input name="certifications" defaultValue={coach?.certifications ?? ""} /></Field>
        <Field label="Experience (years)" name="experienceYears"><Input type="number" name="experienceYears" defaultValue={coach?.experienceYears ?? ""} /></Field>
        <Field label="Photo URL" name="photoUrl"><Input name="photoUrl" defaultValue={coach?.photoUrl ?? ""} placeholder="https://…" /></Field>
        <Field label="Bio" name="bio" className="sm:col-span-2"><Textarea name="bio" defaultValue={coach?.bio ?? ""} /></Field>
      </FormGrid>
      {!editing && <p className="text-xs text-muted">A login is created with default password <code>Welcome@123</code>.</p>}
      <div className="flex justify-end"><SubmitButton>{submitLabel}</SubmitButton></div>
    </form>
  );
}
