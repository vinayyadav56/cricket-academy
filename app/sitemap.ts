import type { MetadataRoute } from "next";
import { prisma, getAcademyId } from "@/lib/db";
import { siteUrl } from "@/lib/seo";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteUrl();
  const staticRoutes = ["", "/about", "/programs", "/coaches", "/teams", "/matches", "/rankings", "/awards", "/events", "/gallery", "/blog", "/news", "/contact", "/join"].map((p) => ({
    url: `${base}${p}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));

  try {
    const academyId = await getAcademyId();
    const [news, events, albums, coaches, matches, pages] = await Promise.all([
      prisma.newsPost.findMany({ where: { academyId, status: "PUBLISHED" }, select: { slug: true, type: true, publishedAt: true } }),
      prisma.event.findMany({ where: { academyId, status: { notIn: ["CANCELLED"] } }, select: { slug: true } }),
      prisma.galleryAlbum.findMany({ where: { academyId }, select: { slug: true } }),
      prisma.coach.findMany({ where: { academyId }, select: { id: true } }),
      prisma.match.findMany({ where: { academyId, status: "COMPLETED" }, select: { id: true } }),
      prisma.cmsPage.findMany({ where: { academyId, status: "PUBLISHED" }, select: { slug: true, updatedAt: true } }),
    ]);
    const dyn: MetadataRoute.Sitemap = [
      ...news.map((n) => ({ url: `${base}/${n.type === "BLOG" ? "blog" : "news"}/${n.slug}`, lastModified: n.publishedAt ?? new Date() })),
      ...events.map((e) => ({ url: `${base}/events/${e.slug}` })),
      ...albums.map((a) => ({ url: `${base}/gallery/${a.slug}` })),
      ...coaches.map((c) => ({ url: `${base}/coaches/${c.id}` })),
      ...matches.map((m) => ({ url: `${base}/matches/${m.id}` })),
      ...pages.map((p) => ({ url: `${base}/${p.slug}`, lastModified: p.updatedAt })),
    ];
    return [...staticRoutes, ...dyn];
  } catch {
    return staticRoutes;
  }
}
