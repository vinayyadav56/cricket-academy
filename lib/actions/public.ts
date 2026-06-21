"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { assertValid, inquirySchema, eventRegistrationSchema } from "@/lib/schemas";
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
    data: { academyId, name: v.name, phone: v.phone, email: v.email ?? null, subject: v.subject ?? null, message: v.message },
  });
  revalidatePath("/admin/inquiries");
  return formOk("Thank you! We'll get back to you soon.");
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
  await prisma.eventRegistration.create({
    data: { academyId, eventId: v.eventId, name: v.name, phone: v.phone, email: v.email ?? null, age: v.age ?? null, message: v.message ?? null, status: "PENDING" },
  });
  revalidatePath(`/admin/events/${v.eventId}`);
  return formOk("You're registered! We'll contact you with details.");
}
