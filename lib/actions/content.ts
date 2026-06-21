"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { assertValid, newsSchema, announcementSchema } from "@/lib/schemas";
import { uniqueSlug } from "@/lib/utils";
import { formError, type FormState } from "@/lib/form";

// --- News ---
export async function createNews(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("news", "create");
  const academyId = await getAcademyId();
  let v;
  try { v = assertValid(newsSchema, Object.fromEntries(formData)); } catch (e) { return formError(e instanceof Error ? e.message : "Invalid"); }
  const post = await prisma.newsPost.create({
    data: { academyId, slug: uniqueSlug(v.title), title: v.title, type: v.type, excerpt: v.excerpt ?? null, body: v.body ?? null, category: v.category ?? "NEWS", coverUrl: v.coverUrl ?? null, status: v.status, publishedAt: v.status === "PUBLISHED" ? new Date() : null, authorId: actor.id, seoTitle: v.seoTitle ?? null, seoDescription: v.seoDescription ?? null, keywords: v.keywords ?? null, ogImageUrl: v.ogImageUrl ?? null },
  });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "NewsPost", entityId: post.id, detail: v.title });
  revalidatePath("/admin/news");
  redirect(`/admin/news/${post.id}`);
}

export async function updateNews(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("news", "edit");
  const academyId = await getAcademyId();
  let v;
  try { v = assertValid(newsSchema, Object.fromEntries(formData)); } catch (e) { return formError(e instanceof Error ? e.message : "Invalid"); }
  const existing = await prisma.newsPost.findUnique({ where: { id }, select: { publishedAt: true } });
  await prisma.newsPost.update({
    where: { id },
    data: { title: v.title, type: v.type, excerpt: v.excerpt ?? null, body: v.body ?? null, category: v.category ?? "NEWS", coverUrl: v.coverUrl ?? null, status: v.status, publishedAt: v.status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : null, seoTitle: v.seoTitle ?? null, seoDescription: v.seoDescription ?? null, keywords: v.keywords ?? null, ogImageUrl: v.ogImageUrl ?? null },
  });
  await audit({ academyId, actorId: actor.id, action: "update", entity: "NewsPost", entityId: id });
  revalidatePath("/admin/news");
  revalidatePath(`/admin/news/${id}`);
  redirect("/admin/news");
}

export async function deleteNews(id: string) {
  const actor = await requirePermission("news", "delete");
  const academyId = await getAcademyId();
  await prisma.newsPost.delete({ where: { id } });
  await audit({ academyId, actorId: actor.id, action: "delete", entity: "NewsPost", entityId: id });
  revalidatePath("/admin/news");
  redirect("/admin/news");
}

// --- Announcements ---
export async function createAnnouncement(_prev: FormState, formData: FormData): Promise<FormState> {
  const actor = await requirePermission("announcements", "create");
  const academyId = await getAcademyId();
  let v;
  try { v = assertValid(announcementSchema, Object.fromEntries(formData)); } catch (e) { return formError(e instanceof Error ? e.message : "Invalid"); }
  await prisma.announcement.create({ data: { academyId, title: v.title, body: v.body, audience: v.audience, pinned: v.pinned, createdById: actor.id } });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Announcement", detail: v.title });
  revalidatePath("/admin/announcements");
  return { ok: true };
}

export async function deleteAnnouncement(id: string) {
  await requirePermission("announcements", "delete");
  await prisma.announcement.delete({ where: { id } });
  revalidatePath("/admin/announcements");
}

// --- Banners ---
export async function createBanner(formData: FormData) {
  const actor = await requirePermission("banners", "create");
  const academyId = await getAcademyId();
  const title = String(formData.get("title") ?? "").trim();
  await prisma.banner.create({
    data: { academyId, placement: String(formData.get("placement") ?? "HOME_HERO"), title: title || null, subtitle: String(formData.get("subtitle") ?? "") || null, imageUrl: String(formData.get("imageUrl") ?? "") || null, linkUrl: String(formData.get("linkUrl") ?? "") || null },
  });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "Banner" });
  revalidatePath("/admin/banners");
}

export async function toggleBanner(id: string, active: boolean) {
  await requirePermission("banners", "edit");
  await prisma.banner.update({ where: { id }, data: { active } });
  revalidatePath("/admin/banners");
}

export async function deleteBanner(id: string) {
  await requirePermission("banners", "delete");
  await prisma.banner.delete({ where: { id } });
  revalidatePath("/admin/banners");
}
