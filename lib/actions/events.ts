"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, eventSchema } from "@/lib/schemas";
import { uniqueSlug, rupeesToPaise } from "@/lib/utils";
import { formError, type FormState } from "@/lib/form";

// --- Events ---
export async function createEvent(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("events", "create");
  const academyId = await getAcademyId();
  let v;
  try { v = assertValid(eventSchema, Object.fromEntries(formData)); } catch (e) { return formError(e instanceof Error ? e.message : "Invalid"); }
  const event = await prisma.event.create({
    data: { academyId, slug: uniqueSlug(v.title), title: v.title, description: v.description ?? null, type: v.type, startDate: new Date(v.startDate), endDate: v.endDate ? new Date(v.endDate) : null, venue: v.venue ?? null, capacity: v.capacity ?? null, feeMinor: rupeesToPaise(v.fee), status: v.status },
  });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Event", entityId: event.id, detail: v.title });
  revalidatePath("/admin/events");
  redirect(`/admin/events/${event.id}`);
}

export async function updateEvent(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("events", "edit");
  const academyId = await getAcademyId();
  let v;
  try { v = assertValid(eventSchema, Object.fromEntries(formData)); } catch (e) { return formError(e instanceof Error ? e.message : "Invalid"); }
  await prisma.event.update({
    where: { id },
    data: { title: v.title, description: v.description ?? null, type: v.type, startDate: new Date(v.startDate), endDate: v.endDate ? new Date(v.endDate) : null, venue: v.venue ?? null, capacity: v.capacity ?? null, feeMinor: rupeesToPaise(v.fee), status: v.status },
  });
  await audit({ academyId, actorId: actor.id, action: "update", entity: "Event", entityId: id });
  revalidatePath(`/admin/events/${id}`);
  redirect(`/admin/events/${id}`);
}

export async function deleteEvent(id: string) {
  const actor = await requirePermission("events", "delete");
  const academyId = await getAcademyId();
  await prisma.event.delete({ where: { id } });
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "Event", entityId: id });
  revalidatePath("/admin/events");
  redirect("/admin/events");
}

export async function setRegistrationStatus(eventId: string, regId: string, status: string) {
  await requirePermission("events", "edit");
  await prisma.eventRegistration.update({ where: { id: regId }, data: { status: status as never } });
  revalidatePath(`/admin/events/${eventId}`);
}

// --- Inquiries ---
export async function setInquiryStatus(id: string, status: string) {
  await requirePermission("inquiries", "edit");
  await prisma.inquiry.update({ where: { id }, data: { status: status as never } });
  revalidatePath("/admin/inquiries");
}

// --- Gallery ---
export async function createAlbum(formData: FormData) {
  const actor = await requirePermission("gallery", "create");
  const academyId = await getAcademyId();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const album = await prisma.galleryAlbum.create({ data: { academyId, slug: uniqueSlug(title), title, category: String(formData.get("category") ?? "GENERAL") } });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "GalleryAlbum", entityId: album.id });
  revalidatePath("/admin/gallery");
  redirect(`/admin/gallery/${album.id}`);
}

export async function addGalleryItem(albumId: string, url: string, caption?: string) {
  await requirePermission("gallery", "edit");
  const count = await prisma.galleryItem.count({ where: { albumId } });
  await prisma.galleryItem.create({ data: { albumId, url, caption: caption ?? null, sortOrder: count } });
  const album = await prisma.galleryAlbum.findUnique({ where: { id: albumId }, select: { coverUrl: true } });
  if (album && !album.coverUrl) await prisma.galleryAlbum.update({ where: { id: albumId }, data: { coverUrl: url } });
  revalidatePath(`/admin/gallery/${albumId}`);
}

export async function deleteGalleryItem(albumId: string, itemId: string) {
  await requirePermission("gallery", "edit");
  await prisma.galleryItem.delete({ where: { id: itemId } });
  revalidatePath(`/admin/gallery/${albumId}`);
}

export async function deleteAlbum(id: string) {
  await requirePermission("gallery", "delete");
  await prisma.galleryAlbum.delete({ where: { id } });
  revalidatePath("/admin/gallery");
  redirect("/admin/gallery");
}
