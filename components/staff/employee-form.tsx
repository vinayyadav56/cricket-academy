"use client";

import { useActionState } from "react";
import { Field, Input, FormGrid, SubmitButton, FormError } from "@/components/form";
import { paiseToRupees } from "@/lib/utils";
import type { FormState } from "@/lib/form";

export function EmployeeForm({
  action,
  employee,
  submitLabel = "Save",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  employee?: { user?: { name: string; email: string }; designation: string; department: string | null; phone: string | null; salaryMinor: number };
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  const editing = !!employee;
  return (
    <form action={formAction} className="space-y-5">
      <FormError error={state?.error} />
      <FormGrid>
        <Field label="Full Name" name="name" required><Input name="name" defaultValue={employee?.user?.name} required /></Field>
        <Field label="Email" name="email" required hint={editing ? "Email can't be changed here" : "Login email"}>
          <Input type="email" name="email" defaultValue={employee?.user?.email} required readOnly={editing} />
        </Field>
        <Field label="Designation" name="designation" required><Input name="designation" defaultValue={employee?.designation} required placeholder="Ground Staff / Trainer…" /></Field>
        <Field label="Department" name="department"><Input name="department" defaultValue={employee?.department ?? ""} /></Field>
        <Field label="Phone" name="phone"><Input name="phone" defaultValue={employee?.phone ?? ""} /></Field>
        <Field label="Monthly Salary (₹)" name="salary"><Input type="number" name="salary" defaultValue={employee ? paiseToRupees(employee.salaryMinor) : 0} /></Field>
      </FormGrid>
      {!editing && <p className="text-xs text-muted">A login is created with default password <code>Welcome@123</code>.</p>}
      <div className="flex justify-end"><SubmitButton>{submitLabel}</SubmitButton></div>
    </form>
  );
}
