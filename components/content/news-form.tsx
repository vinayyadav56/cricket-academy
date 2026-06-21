"use client";

import { useActionState } from "react";
import { Field, Input, Textarea, Select, SubmitButton, FormError } from "@/components/form";
import { ImageUploadField } from "@/components/upload-field";
import { CONTENT_STATUSES } from "@/lib/enums";
import type { FormState } from "@/lib/form";

export function NewsForm({
  action,
  post,
  submitLabel = "Save",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  post?: { title: string; excerpt: string | null; body: string | null; category: string | null; coverUrl: string | null; status: string };
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  return (
    <form action={formAction} className="space-y-4">
      <FormError error={state?.error} />
      <Field label="Title" name="title" required><Input name="title" defaultValue={post?.title} required /></Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Category" name="category"><Input name="category" defaultValue={post?.category ?? "NEWS"} /></Field>
        <Field label="Status" name="status"><Select name="status" defaultValue={post?.status ?? "DRAFT"} options={CONTENT_STATUSES.map((s) => ({ value: s, label: s }))} /></Field>
      </div>
      <Field label="Excerpt" name="excerpt"><Textarea name="excerpt" rows={2} defaultValue={post?.excerpt ?? ""} /></Field>
      <Field label="Body" name="body"><Textarea name="body" rows={8} defaultValue={post?.body ?? ""} /></Field>
      <ImageUploadField name="coverUrl" defaultUrl={post?.coverUrl} label="Cover Image" />
      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
