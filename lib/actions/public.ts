"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { assertValid, inquirySchema, eventRegistrationSchema, leadSchema } from "@/lib/schemas";
import { formError, formOk, type FormState } from "@/lib/form";

export async function submitInquiry(_prev: FormState, formData: FormData): Promise<FormState> {
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(inquirySchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  await prisma.inquiry.create({
    data: { academyId, name: v.name, phone: v.phone, email: v.email ?? null, subject: v.subject ?? null, message: v.message, source: "WEBSITE_CONTACT" },
  });
  revalidatePath("/admin/inquiries");
  return formOk("Thank you! We'll get back to you soon.");
}

/** Shared handler for the Join Academy / Free Trial public forms → creates a lead. */
async function submitLead(formData: FormData, source: "JOIN_ACADEMY" | "FREE_TRIAL"): Promise<FormState> {
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(leadSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  await prisma.inquiry.create({
    data: {
      academyId, name: v.name, phone: v.phone, email: v.email ?? null,
      interestedProgram: v.interestedProgram ?? null,
      subject: source === "FREE_TRIAL" ? "Free Trial Request" : "Join Academy",
      message: v.message ?? "(no message)", source,
    },
  });
  revalidatePath("/admin/inquiries");
  return formOk(source === "FREE_TRIAL" ? "Trial requested! Our team will call you to schedule." : "Thanks for your interest! We'll reach out shortly.");
}

export async function submitJoinLead(_prev: FormState, formData: FormData): Promise<FormState> {
  return submitLead(formData, "JOIN_ACADEMY");
}
export async function submitTrialLead(_prev: FormState, formData: FormData): Promise<FormState> {
  return submitLead(formData, "FREE_TRIAL");
}

export async function registerForEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const academyId = await getAcademyId();
  let v;
  try {
    v = assertValid(eventRegistrationSchema, Object.fromEntries(formData));
  } catch (e) {
    return formError(e instanceof Error ? e.message : "Invalid input");
  }
  const event = await prisma.event.findFirst({ where: { id: v.eventId, academyId } });
  if (!event) return formError("Event not found");
  if (event.status === "CLOSED" || event.status === "CANCELLED" || event.status === "COMPLETED") {
    return formError("Registration for this event is closed.");
  }
  // Roster entry + a lead in the pipeline.
  await prisma.eventRegistration.create({
    data: { academyId, eventId: v.eventId, name: v.name, phone: v.phone, email: v.email ?? null, age: v.age ?? null, message: v.message ?? null, status: "PENDING" },
  });
  await prisma.inquiry.create({
    data: { academyId, name: v.name, phone: v.phone, email: v.email ?? null, eventId: v.eventId, source: "EVENT", interestedProgram: event.title, subject: `Event: ${event.title}`, message: v.message ?? "(event registration)" },
  });
  revalidatePath(`/admin/events/${v.eventId}`);
  revalidatePath("/admin/inquiries");
  return formOk("You're registered! We'll contact you with details.");
}
