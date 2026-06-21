"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";

export async function setLeadStatus(id: string, status: string) {
  const user = await requirePermission("inquiries", "edit");
  const academyId = await getAcademyId();
  await prisma.inquiry.update({ where: { id }, data: { status: status as never } });
  await audit({ academyId, actorId: user.id, action: "status", entity: "Lead", entityId: id, detail: status });
  revalidatePath("/admin/inquiries");
  revalidatePath(`/admin/inquiries/${id}`);
}

export async function assignLead(id: string, assignedToId: string) {
  const user = await requirePermission("inquiries", "edit");
  const academyId = await getAcademyId();
  await prisma.inquiry.update({ where: { id }, data: { assignedToId: assignedToId || null } });
  await audit({ academyId, actorId: user.id, action: "assign", entity: "Lead", entityId: id, detail: assignedToId });
  revalidatePath(`/admin/inquiries/${id}`);
}

export async function updateLeadFields(id: string, formData: FormData) {
  await requirePermission("inquiries", "edit");
  await prisma.inquiry.update({
    where: { id },
    data: {
      interestedProgram: String(formData.get("interestedProgram") ?? "") || null,
      status: (String(formData.get("status") ?? "NEW") || "NEW") as never,
      assignedToId: String(formData.get("assignedToId") ?? "") || null,
    },
  });
  revalidatePath(`/admin/inquiries/${id}`);
  revalidatePath("/admin/inquiries");
}

export async function addLeadNote(inquiryId: string, formData: FormData) {
  const user = await requirePermission("inquiries", "edit");
  const body = String(formData.get("body") ?? "").trim();
  if (!body) return;
  await prisma.leadNote.create({ data: { inquiryId, authorId: user.id, body } });
  revalidatePath(`/admin/inquiries/${inquiryId}`);
}
