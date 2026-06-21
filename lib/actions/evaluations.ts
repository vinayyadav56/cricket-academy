"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission, getCoachId } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, evaluationSchema } from "@/lib/schemas";
import { dispatch } from "@/lib/notify";
import { formError, formOk, type FormState } from "@/lib/form";

export async function addEvaluation(playerId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requirePermission("evaluations", "create");
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(evaluationSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  const coachId = await getCoachId(user.id);
  await prisma.evaluation.create({
    data: {
      academyId, playerId, coachId, kind: v.kind,
      battingRating: v.battingRating ?? null, bowlingRating: v.bowlingRating ?? null,
      fieldingRating: v.fieldingRating ?? null, fitnessRating: v.fitnessRating ?? null,
      notes: v.notes, visibleToParent: v.visibleToParent,
    },
  });
  await audit({ academyId, actorId: user.id, action: "create", entity: "Evaluation", entityId: playerId });

  // Notify the player + linked parents (if visible).
  if (v.visibleToParent) {
    const player = await prisma.player.findUnique({
      where: { id: playerId },
      select: { userId: true, firstName: true, parents: { select: { parent: { select: { userId: true } } } } },
    });
    const recipients = new Set<string>();
    if (player?.userId) recipients.add(player.userId);
    player?.parents.forEach((pc) => recipients.add(pc.parent.userId));
    for (const userId of recipients) {
      await dispatch({ academyId, userId, kind: "FEEDBACK", title: "New coach feedback", body: `A coach added new feedback for ${player?.firstName ?? "your player"}.` });
    }
  }

  revalidatePath(`/admin/players/${playerId}`);
  revalidatePath(`/parent/children/${playerId}`);
  revalidatePath("/player/feedback");
  return formOk("Feedback added");
}

export async function deleteEvaluation(id: string, playerId: string) {
  const user = await requirePermission("evaluations", "edit");
  const academyId = await getAcademyId();
  await prisma.evaluation.delete({ where: { id } });
  await audit({ academyId, actorId: user.id, action: "delete", entity: "Evaluation", entityId: id });
  revalidatePath(`/admin/players/${playerId}`);
}
