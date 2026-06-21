import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card } from "@/components/ui";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  try {
    const academyId = await getAcademyId();
    const page = await prisma.cmsPage.findFirst({ where: { slug, academyId, status: "PUBLISHED" }, select: { title: true, seoTitle: true, seoDescription: true } });
    if (page) return { title: page.seoTitle || page.title, description: page.seoDescription ?? undefined };
  } catch {}
  return {};
}

export default async function CmsPageView({ params }: { params: Promise<{ slug: string }> }) {
  const academyId = await getAcademyId();
  const { slug } = await params;
  const page = await prisma.cmsPage.findFirst({
    where: { slug, academyId, status: "PUBLISHED" },
    include: { blocks: { where: { isVisible: true }, orderBy: { sortOrder: "asc" } } },
  });
  if (!page) notFound();

  return (
    <>
      <PageHero title={page.title} />
      <div className="mx-auto max-w-5xl px-4 py-12 space-y-10">
        {page.blocks.map((b) => {
          const data = (b.data ?? {}) as any;
          if (b.type === "RICH_TEXT") return <div key={b.id} className="whitespace-pre-line leading-relaxed text-muted">{data.text}</div>;
          if (b.type === "FEATURE_GRID") return (
            <div key={b.id} className="grid gap-6 md:grid-cols-3">
              {(data.items ?? []).map((it: any, i: number) => (
                <Card key={i}><h3 className="font-semibold">{it.title}</h3><p className="mt-1 text-sm text-muted">{it.desc}</p></Card>
              ))}
            </div>
          );
          if (b.type === "STATS") return (
            <div key={b.id} className="grid grid-cols-3 gap-6 text-center">
              {(data.items ?? []).map((it: any, i: number) => (
                <Card key={i}><p className="text-3xl font-bold text-brand-700">{it.value}</p><p className="mt-1 text-sm text-muted">{it.label}</p></Card>
              ))}
            </div>
          );
          if (b.type === "CTA") return (
            <Card key={b.id} className="text-center"><h3 className="text-xl font-semibold">{data.title}</h3>{data.buttonHref && <a href={data.buttonHref} className="mt-3 inline-block rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-fg">{data.buttonText ?? "Learn more"}</a>}</Card>
          );
          return <p key={b.id} className="leading-relaxed text-muted">{data.text ?? ""}</p>;
        })}
      </div>
    </>
  );
}
