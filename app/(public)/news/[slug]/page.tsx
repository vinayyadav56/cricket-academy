import Link from "next/link";
import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { formatDate } from "@/lib/utils";

export default async function NewsDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const academyId = await getAcademyId();
  const { slug } = await params;
  const post = await prisma.newsPost.findFirst({ where: { slug, academyId, status: "PUBLISHED" } });
  if (!post) notFound();

  return (
    <>
      <PageHero title={post.title} subtitle={post.excerpt ?? undefined} />
      <article className="mx-auto max-w-3xl px-4 py-12">
        <p className="mb-6 text-sm text-muted">{formatDate(post.publishedAt)}</p>
        {post.coverUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverUrl} alt="" className="mb-6 w-full rounded-xl object-cover" />
        )}
        <div className="whitespace-pre-line leading-relaxed text-[var(--text)]">{post.body}</div>
        <Link href="/news" className="mt-8 inline-block text-sm text-primary">← All news</Link>
      </article>
    </>
  );
}
