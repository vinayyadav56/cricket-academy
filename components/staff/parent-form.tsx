"use client";

import { useActionState } from "react";
import { Field, Input, FormGrid, SubmitButton, FormError } from "@/components/form";
import type { FormState } from "@/lib/form";

export function ParentForm({
  action,
  parent,
  submitLabel = "Save",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  parent?: { user?: { name: string; email: string }; occupation: string | null; phone: string | null; address: string | null };
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  const editing = !!parent;
  return (
    <form action={formAction} className="space-y-5">
      <FormError error={state?.error} />
      <FormGrid>
        <Field label="Full Name" name="name" required><Input name="name" defaultValue={parent?.user?.name} required /></Field>
        <Field label="Email" name="email" required hint={editing ? "Email can't be changed here" : "Login email"}>
          <Input type="email" name="email" defaultValue={parent?.user?.email} required readOnly={editing} />
        </Field>
        <Field label="Phone" name="phone"><Input name="phone" defaultValue={parent?.phone ?? ""} /></Field>
        <Field label="Occupation" name="occupation"><Input name="occupation" defaultValue={parent?.occupation ?? ""} /></Field>
        <Field label="Address" name="address" className="sm:col-span-2"><Input name="address" defaultValue={parent?.address ?? ""} /></Field>
      </FormGrid>
      {!editing && <p className="text-xs text-muted">A login is created with default password <code>Welcome@123</code>.</p>}
      <div className="flex justify-end"><SubmitButton>{submitLabel}</SubmitButton></div>
    </form>
  );
}
