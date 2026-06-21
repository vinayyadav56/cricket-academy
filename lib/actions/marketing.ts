"use server";

import { revalidatePath } from "next/cache";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import type { ModuleKey } from "@/lib/permissions";

const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim() || null;
const num = (fd: FormData, k: string) => {
  const v = Number(fd.get(k));
  return Number.isFinite(v) ? v : null;
};

async function touch(module: ModuleKey) {
  const user = await requirePermission(module, "create");
  const academyId = await getAcademyId();
  return { user, academyId };
}

// --- Testimonials ---
export async function createTestimonial(fd: FormData) {
  const { academyId } = await touch("testimonials");
  const quote = str(fd, "quote"), authorName = str(fd, "authorName");
  if (!quote || !authorName) return;
  await prisma.testimonial.create({ data: { academyId, authorName, role: str(fd, "role"), quote, photoUrl: str(fd, "photoUrl"), rating: num(fd, "rating") ?? 5 } });
  revalidatePath("/admin/testimonials");
}
export async function deleteTestimonial(id: string) {
  await requirePermission("testimonials", "delete");
  await prisma.testimonial.delete({ where: { id } });
  revalidatePath("/admin/testimonials");
}

// --- Sponsors ---
export async function createSponsor(fd: FormData) {
  const { academyId } = await touch("sponsors");
  const name = str(fd, "name");
  if (!name) return;
  await prisma.sponsor.create({ data: { academyId, name, logoUrl: str(fd, "logoUrl"), websiteUrl: str(fd, "websiteUrl"), tier: str(fd, "tier") } });
  revalidatePath("/admin/sponsors");
}
export async function deleteSponsor(id: string) {
  await requirePermission("sponsors", "delete");
  await prisma.sponsor.delete({ where: { id } });
  revalidatePath("/admin/sponsors");
}

// --- Featured videos ---
export async function createVideo(fd: FormData) {
  const { academyId } = await touch("videos");
  const title = str(fd, "title"), youtubeUrl = str(fd, "youtubeUrl");
  if (!title || !youtubeUrl) return;
  await prisma.featuredVideo.create({ data: { academyId, title, youtubeUrl, category: str(fd, "category") } });
  revalidatePath("/admin/videos");
}
export async function deleteVideo(id: string) {
  await requirePermission("videos", "delete");
  await prisma.featuredVideo.delete({ where: { id } });
  revalidatePath("/admin/videos");
}

// --- Facilities ---
export async function createFacility(fd: FormData) {
  const { academyId } = await touch("facilities");
  const name = str(fd, "name");
  if (!name) return;
  await prisma.facility.create({ data: { academyId, name, description: str(fd, "description"), imageUrl: str(fd, "imageUrl"), icon: str(fd, "icon") } });
  revalidatePath("/admin/facilities");
}
export async function deleteFacility(id: string) {
  await requirePermission("facilities", "delete");
  await prisma.facility.delete({ where: { id } });
  revalidatePath("/admin/facilities");
}

// --- Achievements ---
export async function createAchievement(fd: FormData) {
  const { academyId } = await touch("achievements");
  const title = str(fd, "title");
  if (!title) return;
  await prisma.achievement.create({ data: { academyId, title, description: str(fd, "description"), year: num(fd, "year"), level: str(fd, "level"), imageUrl: str(fd, "imageUrl") } });
  revalidatePath("/admin/achievements");
}
export async function deleteAchievement(id: string) {
  await requirePermission("achievements", "delete");
  await prisma.achievement.delete({ where: { id } });
  revalidatePath("/admin/achievements");
}

// --- Player featured toggle ---
export async function setPlayerFeatured(playerId: string, isFeatured: boolean) {
  const user = await requirePermission("players", "edit");
  const academyId = await getAcademyId();
  await prisma.player.update({ where: { id: playerId }, data: { isFeatured } });
  await audit({ academyId, actorId: user.id, action: "feature", entity: "Player", entityId: playerId, detail: String(isFeatured) });
  revalidatePath(`/admin/players/${playerId}`);
}
