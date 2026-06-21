"use client";

import { useActionState } from "react";
import { Field, Input, Textarea, Select, FormGrid, SubmitButton, FormError } from "@/components/form";
import { EVENT_TYPES, EVENT_TYPE_LABELS, EVENT_STATUS_LABELS } from "@/lib/enums";
import { paiseToRupees } from "@/lib/utils";
import type { FormState } from "@/lib/form";

const dt = (d?: Date | null) => (d ? new Date(d).toISOString().slice(0, 10) : "");

export function EventForm({
  action,
  event,
  submitLabel = "Save",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  event?: { title: string; description: string | null; type: string; startDate: Date; endDate: Date | null; venue: string | null; capacity: number | null; feeMinor: number; status: string };
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  return (
    <form action={formAction} className="space-y-4">
      <FormError error={state?.error} />
      <Field label="Title" name="title" required><Input name="title" defaultValue={event?.title} required /></Field>
      <FormGrid>
        <Field label="Type" name="type"><Select name="type" defaultValue={event?.type ?? "CAMP"} options={EVENT_TYPES.map((t) => ({ value: t, label: EVENT_TYPE_LABELS[t] }))} /></Field>
        <Field label="Status" name="status"><Select name="status" defaultValue={event?.status ?? "UPCOMING"} options={Object.entries(EVENT_STATUS_LABELS).map(([v, label]) => ({ value: v, label }))} /></Field>
        <Field label="Start Date" name="startDate" required><Input type="date" name="startDate" defaultValue={dt(event?.startDate)} required /></Field>
        <Field label="End Date" name="endDate"><Input type="date" name="endDate" defaultValue={dt(event?.endDate)} /></Field>
        <Field label="Venue" name="venue"><Input name="venue" defaultValue={event?.venue ?? ""} /></Field>
        <Field label="Capacity" name="capacity"><Input type="number" name="capacity" defaultValue={event?.capacity ?? ""} /></Field>
        <Field label="Fee (₹, 0 = free)" name="fee"><Input type="number" name="fee" defaultValue={event ? paiseToRupees(event.feeMinor) : 0} /></Field>
      </FormGrid>
      <Field label="Description" name="description"><Textarea name="description" rows={5} defaultValue={event?.description ?? ""} /></Field>
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
