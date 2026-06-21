import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, EmptyState, Badge } from "@/components/ui";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "News" };

export default async function NewsPage() {
  let posts: any[] = [];
  try {
    const academyId = await getAcademyId();
    posts = await prisma.newsPost.findMany({ where: { academyId, status: "PUBLISHED", type: "NEWS" }, orderBy: { publishedAt: "desc" } });
  } catch {}

  return (
    <>
      <PageHero title="News & Highlights" subtitle="The latest from our academy — results, achievements and announcements." />
      <section className="mx-auto max-w-5xl px-4 py-12">
        {posts.length === 0 ? (
          <EmptyState title="No news yet" />
        ) : (
          <div className="grid gap-6 md:grid-cols-2">
            {posts.map((p) => (
              <Card key={p.id}>
                {p.category && <Badge tone="purple">{p.category}</Badge>}
                <Link href={`/news/${p.slug}`} className="mt-2 block text-xl font-semibold hover:text-primary">{p.title}</Link>
                {p.excerpt && <p className="mt-1 text-sm text-muted">{p.excerpt}</p>}
                <p className="mt-3 text-xs text-muted">{formatDate(p.publishedAt)}</p>
              </Card>
            ))}
          </div>
        )}
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";
