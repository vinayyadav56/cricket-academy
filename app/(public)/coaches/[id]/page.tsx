import { notFound } from "next/navigation";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, Avatar, Badge } from "@/components/ui";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  try {
    const academyId = await getAcademyId();
    const coach = await prisma.coach.findFirst({ where: { id, academyId }, include: { user: { select: { name: true } } } });
    if (coach) return buildMetadata({ title: `${coach.user.name} — Coach`, description: coach.bio ?? coach.specialization ?? undefined, path: `/coaches/${id}`, ogImage: coach.photoUrl });
  } catch {}
  return buildMetadata({ title: "Coach", path: `/coaches/${id}` });
}

export default async function CoachProfilePage({ params }: { params: Promise<{ id: string }> }) {
  const academyId = await getAcademyId();
  const { id } = await params;
  const coach = await prisma.coach.findFirst({ where: { id, academyId }, include: { user: { select: { name: true } }, teams: { select: { id: true, name: true, ageGroup: true } } } });
  if (!coach) notFound();

  return (
    <>
      <PageHero title={coach.user.name} subtitle={coach.specialization ?? "Coach"} />
      <section className="mx-auto max-w-4xl px-4 py-12">
        <div className="flex flex-col items-center gap-6 sm:flex-row sm:items-start">
          <Avatar name={coach.user.name} src={coach.photoUrl} size={120} />
          <div className="flex-1">
            <div className="flex flex-wrap gap-2">
              {coach.specialization && <Badge tone="blue">{coach.specialization}</Badge>}
              {coach.qualification && <Badge tone="purple">{coach.qualification}</Badge>}
              {coach.experienceYears && <Badge tone="green">{coach.experienceYears} yrs</Badge>}
            </div>
            {coach.bio && <p className="mt-4 leading-relaxed text-muted">{coach.bio}</p>}
            {coach.certifications && <p className="mt-3 text-sm"><span className="font-medium">Certifications:</span> {coach.certifications}</p>}
            {coach.teams.length > 0 && (
              <div className="mt-4">
                <p className="text-sm font-medium">Teams coached</p>
                <div className="mt-2 flex flex-wrap gap-2">{coach.teams.map((t) => <Badge key={t.id} tone="gray">{t.name}</Badge>)}</div>
              </div>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
