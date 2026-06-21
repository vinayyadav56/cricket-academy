"use client";

import { useActionState } from "react";
import { Field, Input, Textarea, Select, SubmitButton, FormError } from "@/components/form";
import { ImageUploadField } from "@/components/upload-field";
import { createAnnouncement } from "@/lib/actions/content";
import type { FormState } from "@/lib/form";

export function AnnouncementForm() {
  const [state, formAction] = useActionState(createAnnouncement, {} as FormState);
  return (
    <form action={formAction} className="space-y-3">
      <FormError error={state?.error} />
      {state?.ok && <p className="text-sm text-emerald-600">Posted.</p>}
      <Field label="Title" name="title" required><Input name="title" required /></Field>
      <Field label="Body" name="body" required><Textarea name="body" rows={3} required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Audience" name="audience"><Select name="audience" options={["ALL", "PLAYERS", "PARENTS", "COACHES", "EMPLOYEES"].map((a) => ({ value: a, label: a }))} /></Field>
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" name="pinned" value="true" /> Pin to top</label>
      </div>
      <SubmitButton>Post Announcement</SubmitButton>
    </form>
  );
}

export function BannerForm({ action }: { action: (fd: FormData) => Promise<void> }) {
  return (
    <form action={action} className="space-y-3">
      <Field label="Title" name="title"><Input name="title" placeholder="Headline" /></Field>
      <Field label="Subtitle" name="subtitle"><Input name="subtitle" /></Field>
      <ImageUploadField name="imageUrl" label="Banner Image" />
      <div className="grid grid-cols-2 gap-3">
        <Field label="Placement" name="placement"><Select name="placement" options={[{ value: "HOME_HERO", label: "Home Hero" }, { value: "ANNOUNCEMENT_BAR", label: "Announcement Bar" }]} /></Field>
        <Field label="Link URL" name="linkUrl"><Input name="linkUrl" placeholder="/events" /></Field>
      </div>
      <SubmitButton>Add Banner</SubmitButton>
    </form>
  );
}
