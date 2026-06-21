import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { ArticleJsonLd } from "@/components/seo/json-ld";
import { buildMetadata, siteUrl } from "@/lib/seo";
import { formatDate } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const academyId = await getAcademyId();
    const post = await prisma.newsPost.findFirst({ where: { slug, academyId, status: "PUBLISHED" } });
    if (post) return buildMetadata({ title: post.seoTitle || post.title, description: post.seoDescription || post.excerpt || undefined, keywords: post.keywords, ogImage: post.ogImageUrl || post.coverUrl, canonical: post.canonicalUrl, path: `/blog/${slug}`, type: "article" });
  } catch {}
  return buildMetadata({ title: "Blog", path: `/blog/${slug}` });
}

export default async function BlogDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const academyId = await getAcademyId();
  const { slug } = await params;
  const post = await prisma.newsPost.findFirst({ where: { slug, academyId, status: "PUBLISHED" } });
  if (!post) notFound();

  return (
    <>
      <ArticleJsonLd title={post.title} description={post.excerpt} datePublished={post.publishedAt?.toISOString()} image={post.ogImageUrl || post.coverUrl} url={`${siteUrl()}/blog/${slug}`} />
      <PageHero title={post.title} subtitle={post.excerpt ?? undefined} />
      <article className="mx-auto max-w-3xl px-4 py-12">
        <p className="mb-6 text-sm text-muted">{post.category} · {formatDate(post.publishedAt)}</p>
        {post.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverUrl} alt="" className="mb-6 w-full rounded-xl object-cover" />
        )}
        <div className="whitespace-pre-line leading-relaxed text-[var(--text)]">{post.body}</div>
        <Link href="/blog" className="mt-8 inline-block text-sm text-primary">← All articles</Link>
      </article>
    </>
  );
}
