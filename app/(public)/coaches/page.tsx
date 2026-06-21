import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { PageHero } from "@/components/site/page-hero";
import { Card, EmptyState, Avatar } from "@/components/ui";
import { buildMetadata } from "@/lib/seo";

export const dynamic = "force-dynamic";
export async function generateMetadata() {
  return buildMetadata({ title: "Our Coaches", description: "Meet our certified, experienced cricket coaches.", path: "/coaches" });
}

export default async function PublicCoachesPage() {
  let coaches: any[] = [];
  try {
    const academyId = await getAcademyId();
    coaches = await prisma.coach.findMany({ where: { academyId }, include: { user: { select: { name: true } }, _count: { select: { teams: true } } }, orderBy: { joinedAt: "asc" } });
  } catch {}

  return (
    <>
      <PageHero title="Our Coaches" subtitle="Certified, experienced mentors dedicated to developing every player." />
      <section className="mx-auto max-w-6xl px-4 py-12">
        {coaches.length === 0 ? <EmptyState title="No coaches listed yet" /> : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {coaches.map((c) => (
              <Link key={c.id} href={`/coaches/${c.id}`}>
                <Card>
                  <div className="flex items-center gap-4">
                    <Avatar name={c.user.name} src={c.photoUrl} size={64} />
                    <div>
                      <h3 className="font-semibold hover:text-primary">{c.user.name}</h3>
                      <p className="text-sm text-muted">{c.specialization ?? "Head Coach"}</p>
                      {c.experienceYears && <p className="text-xs text-muted">{c.experienceYears} yrs experience</p>}
                    </div>
                  </div>
                  {c.bio && <p className="mt-3 line-clamp-3 text-sm text-muted">{c.bio}</p>}
                </Card>
              </Link>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
