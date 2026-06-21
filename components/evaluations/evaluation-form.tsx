"use client";

import { useActionState } from "react";
import { Field, Input, Textarea, Select, SubmitButton, FormError } from "@/components/form";
import { addEvaluation } from "@/lib/actions/evaluations";
import type { FormState } from "@/lib/form";

export function EvaluationForm({ playerId }: { playerId: string }) {
  const [state, formAction] = useActionState(addEvaluation.bind(null, playerId), {} as FormState);
  return (
    <form action={formAction} className="space-y-3">
      <FormError error={state?.error} />
      {state?.ok && <p className="text-sm text-emerald-600">{state.message}</p>}
      <Field label="Type" name="kind">
        <Select name="kind" options={[{ value: "TECHNICAL", label: "Technical" }, { value: "FITNESS", label: "Fitness" }, { value: "FEEDBACK", label: "General Feedback" }]} />
      </Field>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Field label="Batting /10" name="battingRating"><Input type="number" min="0" max="10" name="battingRating" /></Field>
        <Field label="Bowling /10" name="bowlingRating"><Input type="number" min="0" max="10" name="bowlingRating" /></Field>
        <Field label="Fielding /10" name="fieldingRating"><Input type="number" min="0" max="10" name="fieldingRating" /></Field>
        <Field label="Fitness /10" name="fitnessRating"><Input type="number" min="0" max="10" name="fitnessRating" /></Field>
      </div>
      <Field label="Notes" name="notes" required><Textarea name="notes" rows={3} required placeholder="Strengths, areas to work on, drills…" /></Field>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="visibleToParent" value="true" defaultChecked /> Visible to parent &amp; player
      </label>
      <SubmitButton>Add Feedback</SubmitButton>
    </form>
  );
}
