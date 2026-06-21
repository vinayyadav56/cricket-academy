import type { Metadata } from "next";
import { prisma, getAcademyId } from "@/lib/db";

/** Public site origin for absolute OG/canonical URLs. */
export function siteUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.AUTH_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : "") ||
    "http://localhost:3000"
  ).replace(/\/$/, "");
}

type SeoInput = {
  title?: string;
  description?: string;
  keywords?: string | null;
  ogImage?: string | null;
  canonical?: string | null;
  path?: string;
  type?: "website" | "article";
};

/** Build a full Next Metadata object (title/description/keywords/OG/twitter/canonical). */
export async function buildMetadata(input: SeoInput): Promise<Metadata> {
  let academy: { name: string; tagline: string | null; ogImageUrl: string | null; logoUrl: string | null } | null = null;
  try {
    const id = await getAcademyId();
    academy = await prisma.academy.findUnique({ where: { id }, select: { name: true, tagline: true, ogImageUrl: true, logoUrl: true } });
  } catch {}

  const base = siteUrl();
  const siteName = academy?.name || process.env.NEXT_PUBLIC_SITE_NAME || "Nextgen Cricket Academy";
  const title = input.title || siteName;
  const description = input.description || academy?.tagline || "Professional cricket academy — coaching, performance analytics, rankings and a clear pathway from juniors to seniors.";
  const ogImage = input.ogImage || academy?.ogImageUrl || academy?.logoUrl || undefined;
  const url = input.canonical || (input.path ? `${base}${input.path}` : base);

  return {
    title,
    description,
    keywords: input.keywords || undefined,
    alternates: { canonical: url },
    openGraph: {
      title, description, url, siteName,
      type: input.type || "website",
      images: ogImage ? [{ url: ogImage }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title, description,
      images: ogImage ? [ogImage] : undefined,
    },
  };
}
