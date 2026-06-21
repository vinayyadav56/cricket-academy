"use client";

import { useActionState } from "react";
import { Field, Input, Select, FormGrid, SubmitButton, FormError } from "@/components/form";
import { SectionTitle } from "@/components/ui";
import type { FormState } from "@/lib/form";
import {
  PLAYING_ROLES, PLAYING_ROLE_LABELS, BATTING_STYLES, BATTING_STYLE_LABELS,
  BOWLING_STYLES, BOWLING_STYLE_LABELS, GENDERS, AGE_CATEGORIES, PLAYER_STATUS_LABELS,
} from "@/lib/enums";

type Player = {
  firstName: string; lastName: string; dob: Date | null; gender: string;
  bloodGroup: string | null; aadhaar: string | null; address: string | null;
  city: string | null; state: string | null; pincode: string | null;
  fatherName: string | null; motherName: string | null; parentPhone: string | null; parentEmail: string | null;
  playingRole: string; battingStyle: string; bowlingStyle: string;
  category: string | null; batch: string | null; jerseyNo: number | null; status: string;
  heightCm: number | null; weightKg: number | null; fitnessScore: number; photoUrl: string | null;
};

const opts = (arr: readonly string[], labels?: Record<string, string>) =>
  arr.map((v) => ({ value: v, label: labels?.[v] ?? v }));

export function PlayerForm({
  action,
  player,
  submitLabel = "Save Player",
}: {
  action: (prev: FormState, fd: FormData) => Promise<FormState>;
  player?: Player;
  submitLabel?: string;
}) {
  const [state, formAction] = useActionState(action, {} as FormState);
  const d = player;
  const date = d?.dob ? new Date(d.dob).toISOString().slice(0, 10) : "";

  return (
    <form action={formAction} className="space-y-8">
      <FormError error={state?.error} />

      <section>
        <SectionTitle>Personal Details</SectionTitle>
        <FormGrid>
          <Field label="First Name" name="firstName" required><Input name="firstName" id="firstName" defaultValue={d?.firstName} required /></Field>
          <Field label="Last Name" name="lastName" required><Input name="lastName" id="lastName" defaultValue={d?.lastName} required /></Field>
          <Field label="Date of Birth" name="dob"><Input type="date" name="dob" id="dob" defaultValue={date} /></Field>
          <Field label="Gender" name="gender"><Select name="gender" id="gender" defaultValue={d?.gender ?? "MALE"} options={opts(GENDERS)} /></Field>
          <Field label="Blood Group" name="bloodGroup"><Input name="bloodGroup" defaultValue={d?.bloodGroup ?? ""} placeholder="O+" /></Field>
          <Field label="Aadhaar Number" name="aadhaar"><Input name="aadhaar" defaultValue={d?.aadhaar ?? ""} /></Field>
          <Field label="Address" name="address" className="sm:col-span-2"><Input name="address" defaultValue={d?.address ?? ""} /></Field>
          <Field label="City" name="city"><Input name="city" defaultValue={d?.city ?? ""} /></Field>
          <Field label="State" name="state"><Input name="state" defaultValue={d?.state ?? ""} /></Field>
          <Field label="Pincode" name="pincode"><Input name="pincode" defaultValue={d?.pincode ?? ""} /></Field>
          <Field label="Photo URL" name="photoUrl"><Input name="photoUrl" defaultValue={d?.photoUrl ?? ""} placeholder="https://…" /></Field>
        </FormGrid>
      </section>

      <section>
        <SectionTitle>Parent / Guardian</SectionTitle>
        <FormGrid>
          <Field label="Father's Name" name="fatherName"><Input name="fatherName" defaultValue={d?.fatherName ?? ""} /></Field>
          <Field label="Mother's Name" name="motherName"><Input name="motherName" defaultValue={d?.motherName ?? ""} /></Field>
          <Field label="Parent Mobile" name="parentPhone"><Input name="parentPhone" defaultValue={d?.parentPhone ?? ""} /></Field>
          <Field label="Parent Email" name="parentEmail"><Input type="email" name="parentEmail" defaultValue={d?.parentEmail ?? ""} /></Field>
        </FormGrid>
      </section>

      <section>
        <SectionTitle>Cricket Information</SectionTitle>
        <FormGrid>
          <Field label="Player Role" name="playingRole"><Select name="playingRole" defaultValue={d?.playingRole ?? "BATSMAN"} options={opts(PLAYING_ROLES, PLAYING_ROLE_LABELS)} /></Field>
          <Field label="Batting Style" name="battingStyle"><Select name="battingStyle" defaultValue={d?.battingStyle ?? "RIGHT_HAND"} options={opts(BATTING_STYLES, BATTING_STYLE_LABELS)} /></Field>
          <Field label="Bowling Style" name="bowlingStyle"><Select name="bowlingStyle" defaultValue={d?.bowlingStyle ?? "NONE"} options={opts(BOWLING_STYLES, BOWLING_STYLE_LABELS)} /></Field>
          <Field label="Playing Category" name="category"><Select name="category" defaultValue={d?.category ?? "U14"} options={opts(AGE_CATEGORIES)} /></Field>
          <Field label="Batch" name="batch"><Input name="batch" defaultValue={d?.batch ?? ""} placeholder="Morning / Evening" /></Field>
          <Field label="Jersey No" name="jerseyNo"><Input type="number" name="jerseyNo" defaultValue={d?.jerseyNo ?? ""} /></Field>
          <Field label="Status" name="status"><Select name="status" defaultValue={d?.status ?? "TRIAL"} options={opts(Object.keys(PLAYER_STATUS_LABELS), PLAYER_STATUS_LABELS)} /></Field>
        </FormGrid>
      </section>

      <section>
        <SectionTitle>Physical</SectionTitle>
        <FormGrid>
          <Field label="Height (cm)" name="heightCm"><Input type="number" step="0.1" name="heightCm" defaultValue={d?.heightCm ?? ""} /></Field>
          <Field label="Weight (kg)" name="weightKg"><Input type="number" step="0.1" name="weightKg" defaultValue={d?.weightKg ?? ""} /></Field>
          <Field label="Fitness Score (0–100)" name="fitnessScore"><Input type="number" min="0" max="100" name="fitnessScore" defaultValue={d?.fitnessScore ?? 0} /></Field>
        </FormGrid>
      </section>

      <div className="flex justify-end gap-2">
        <SubmitButton>{submitLabel}</SubmitButton>
      </div>
    </form>
  );
}
