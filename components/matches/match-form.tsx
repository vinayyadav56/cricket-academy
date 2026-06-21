"use client";

import { useActionState, useState } from "react";
import { Field, Input, Select, FormGrid, SubmitButton, FormError } from "@/components/form";
import { MATCH_TYPES, MATCH_TYPE_LABELS } from "@/lib/enums";
import type { FormState } from "@/lib/form";

export function MatchForm({
  action,
  teams,
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  teams: { id: string; name: string }[];
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  const [opponentType, setOpponentType] = useState<"team" | "external">("external");

  return (
    <form action={formAction} className="space-y-5">
      <FormError error={state?.error} />
      <FormGrid>
        <Field label="Match Title" name="title" required className="sm:col-span-2"><Input name="title" required placeholder="U16 Warriors vs City CC" /></Field>
        <Field label="Match Type" name="matchType"><Select name="matchType" options={MATCH_TYPES.map((t) => ({ value: t, label: MATCH_TYPE_LABELS[t] }))} /></Field>
        <Field label="Overs per side" name="oversPerSide"><Input type="number" name="oversPerSide" defaultValue={20} /></Field>
        <Field label="Venue" name="venue"><Input name="venue" placeholder="Main Ground" /></Field>
        <Field label="Date & Time" name="scheduledAt"><Input type="datetime-local" name="scheduledAt" /></Field>

        <Field label="Academy (Home) Team" name="homeTeamId" required>
          <Select name="homeTeamId" required options={[{ value: "", label: "Select team…" }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
        </Field>

        <Field label="Opponent">
          <select className="field" value={opponentType} onChange={(e) => setOpponentType(e.target.value as "team" | "external")}>
            <option value="external">External (name only)</option>
            <option value="team">Another academy team</option>
          </select>
        </Field>

        {opponentType === "team" ? (
          <Field label="Opponent Team" name="awayTeamId" className="sm:col-span-2">
            <Select name="awayTeamId" options={[{ value: "", label: "Select team…" }, ...teams.map((t) => ({ value: t.id, label: t.name }))]} />
          </Field>
        ) : (
          <Field label="Opponent Name" name="opponentName" className="sm:col-span-2"><Input name="opponentName" placeholder="City Cricket Club" /></Field>
        )}
      </FormGrid>
      <div className="flex justify-end"><SubmitButton>Create Match</SubmitButton></div>
    </form>
  );
}
