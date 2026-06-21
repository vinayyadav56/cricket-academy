"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { requirePermission } from "@/lib/rbac";
import { audit } from "@/lib/audit";
import { uniqueSlug } from "@/lib/utils";

export async function createPage(formData: FormData) {
  const actor = await requirePermission("cms", "create");
  const academyId = await getAcademyId();
  const title = String(formData.get("title") ?? "").trim();
  if (!title) return;
  const page = await prisma.cmsPage.create({ data: { academyId, slug: uniqueSlug(title), title, status: "DRAFT" } });
  await audit({ academyId, actorId: actor.id, action: "create", entity: "CmsPage", entityId: page.id, detail: title });
  revalidatePath("/admin/cms");
  redirect(`/admin/cms/${page.id}`);
}

export async function updatePage(id: string, formData: FormData) {
  await requirePermission("cms", "edit");
  await prisma.cmsPage.update({
    where: { id },
    data: {
      title: String(formData.get("title") ?? ""),
      status: String(formData.get("status") ?? "DRAFT") as never,
      seoTitle: String(formData.get("seoTitle") ?? "") || null,
      seoDescription: String(formData.get("seoDescription") ?? "") || null,
    },
  });
  revalidatePath(`/admin/cms/${id}`);
}

export async function deletePage(id: string) {
  await requirePermission("cms", "delete");
  await prisma.cmsPage.delete({ where: { id } });
  revalidatePath("/admin/cms");
  redirect("/admin/cms");
}

export async function addRichTextBlock(pageId: string, formData: FormData) {
  await requirePermission("cms", "edit");
  const text = String(formData.get("text") ?? "").trim();
  if (!text) return;
  const count = await prisma.cmsBlock.count({ where: { pageId } });
  await prisma.cmsBlock.create({ data: { pageId, type: "RICH_TEXT", data: { text }, sortOrder: count } });
  revalidatePath(`/admin/cms/${pageId}`);
}

export async function deleteBlock(pageId: string, blockId: string) {
  await requirePermission("cms", "edit");
  await prisma.cmsBlock.delete({ where: { id: blockId } });
  revalidatePath(`/admin/cms/${pageId}`);
}
