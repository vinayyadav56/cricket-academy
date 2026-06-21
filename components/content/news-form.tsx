"use client";

import { useActionState } from "react";
import { Field, Input, Textarea, Select, SubmitButton, FormError } from "@/components/form";
import { ImageUploadField } from "@/components/upload-field";
import { CONTENT_STATUSES } from "@/lib/enums";
import type { FormState } from "@/lib/form";

const NEWS_CATEGORIES = ["Academy News", "Match Reports", "Tournament News", "Player Achievements", "Selection News"];
const BLOG_CATEGORIES = ["Batting Tips", "Bowling Tips", "Fitness", "Nutrition", "Match Analysis", "Academy Updates"];

type Post = {
  title: string; type?: string; excerpt: string | null; body: string | null; category: string | null; coverUrl: string | null; status: string;
  seoTitle?: string | null; seoDescription?: string | null; keywords?: string | null; ogImageUrl?: string | null;
};

export function NewsForm({
  action,
  post,
  submitLabel = "Save",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  post?: Post;
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  return (
    <form action={formAction} className="space-y-4">
      <FormError error={state?.error} />
      <Field label="Title" name="title" required><Input name="title" defaultValue={post?.title} required /></Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Type" name="type"><Select name="type" defaultValue={post?.type ?? "NEWS"} options={[{ value: "NEWS", label: "News" }, { value: "BLOG", label: "Blog / Tips" }]} /></Field>
        <Field label="Category" name="category">
          <Input name="category" defaultValue={post?.category ?? "Academy News"} list="cat-list" />
          <datalist id="cat-list">{[...NEWS_CATEGORIES, ...BLOG_CATEGORIES].map((c) => <option key={c} value={c} />)}</datalist>
        </Field>
        <Field label="Status" name="status"><Select name="status" defaultValue={post?.status ?? "DRAFT"} options={CONTENT_STATUSES.map((s) => ({ value: s, label: s }))} /></Field>
      </div>
      <Field label="Excerpt" name="excerpt"><Textarea name="excerpt" rows={2} defaultValue={post?.excerpt ?? ""} /></Field>
      <Field label="Body" name="body"><Textarea name="body" rows={8} defaultValue={post?.body ?? ""} /></Field>
      <ImageUploadField name="coverUrl" defaultUrl={post?.coverUrl} label="Cover Image" />

      <details className="rounded-lg border border-line p-3">
        <summary className="cursor-pointer text-sm font-medium text-primary">SEO settings</summary>
        <div className="mt-3 space-y-3">
          <Field label="Meta Title" name="seoTitle"><Input name="seoTitle" defaultValue={post?.seoTitle ?? ""} /></Field>
          <Field label="Meta Description" name="seoDescription"><Textarea name="seoDescription" rows={2} defaultValue={post?.seoDescription ?? ""} /></Field>
          <Field label="Keywords" name="keywords"><Input name="keywords" defaultValue={post?.keywords ?? ""} placeholder="comma, separated" /></Field>
          <Field label="OG Image URL" name="ogImageUrl"><Input name="ogImageUrl" defaultValue={post?.ogImageUrl ?? ""} /></Field>
        </div>
      </details>

      <SubmitButton>{submitLabel}</SubmitButton>
    </form>
  );
}
