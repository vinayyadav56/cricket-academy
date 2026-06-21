import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { Card, Avatar, LinkButton } from "@/components/ui";
import { formatDate, monthKey } from "@/lib/utils";
import { EVENT_TYPE_LABELS } from "@/lib/enums";

export default async function HomePage() {
  let academyId: string | null = null;
  try {
    academyId = await getAcademyId();
  } catch {
    // Not seeded yet — render a minimal placeholder.
  }

  if (!academyId) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-3xl font-bold">Cricket Academy Platform</h1>
        <p className="mt-3 text-muted">The database hasn’t been seeded yet. Run <code>npm run db:seed</code>.</p>
      </section>
    );
  }

  const [hero, players, coaches, teams, matches, topRanked, events, news] = await Promise.all([
    prisma.banner.findFirst({ where: { academyId, placement: "HOME_HERO", active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.player.count({ where: { academyId, status: "ACTIVE" } }),
    prisma.coach.count({ where: { academyId } }),
    prisma.team.count({ where: { academyId } }),
    prisma.match.count({ where: { academyId } }),
    prisma.rankingScore.findMany({
      where: { academyId, period: "MONTHLY", periodKey: monthKey(), category: "OVERALL" },
      orderBy: { rank: "asc" },
      take: 5,
      include: { player: true },
    }),
    prisma.event.findMany({ where: { academyId, status: { in: ["UPCOMING", "OPEN"] } }, orderBy: { startDate: "asc" }, take: 3 }),
    prisma.newsPost.findMany({ where: { academyId, status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 3 }),
  ]);

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden bg-brand-700 text-white">
        <div className="mx-auto max-w-6xl px-4 py-20 lg:py-28">
          <p className="mb-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-wider">
            {hero?.subtitle ?? "Premier Cricket Academy"}
          </p>
          <h1 className="max-w-3xl text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            {hero?.title ?? "Where future cricket stars are made."}
          </h1>
          <p className="mt-5 max-w-xl text-lg text-brand-100">
            Professional coaching, digital scorecards, performance analytics and a clear pathway from U10 to the senior squad.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <LinkButton href="/contact" className="bg-white text-brand-700 hover:bg-brand-50">Join the Academy</LinkButton>
            <Link href="/rankings" className="rounded-lg border border-white/40 px-4 py-2 text-sm font-medium hover:bg-white/10">
              View Rankings
            </Link>
          </div>
        </div>
      </section>

      {/* Stats */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 lg:grid-cols-4">
          {[
            { label: "Active Players", value: players },
            { label: "Expert Coaches", value: coaches },
            { label: "Teams", value: teams },
            { label: "Matches Played", value: matches },
          ].map((s) => (
            <div key={s.label} className="text-center">
              <p className="text-4xl font-bold text-brand-700">{s.value}+</p>
              <p className="mt-1 text-sm text-muted">{s.label}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Programs */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl font-bold">Coaching Programs</h2>
        <p className="mx-auto mt-2 max-w-xl text-center text-muted">Structured development at every age and skill level.</p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { t: "Junior Development", d: "U10–U14 foundation coaching — technique, fitness and game sense.", i: "🎯" },
            { t: "Youth Academy", d: "U16–U19 advanced training, match exposure and analytics.", i: "🏏" },
            { t: "Elite & Senior", d: "High-performance training, fitness science and selection pathway.", i: "🏆" },
          ].map((p) => (
            <Card key={p.t}>
              <div className="text-3xl">{p.i}</div>
              <h3 className="mt-3 text-lg font-semibold">{p.t}</h3>
              <p className="mt-1 text-sm text-muted">{p.d}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Top ranked */}
      {topRanked.length > 0 && (
        <section className="bg-surface-2 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center justify-between">
              <h2 className="text-3xl font-bold">Top Ranked Players</h2>
              <Link href="/rankings" className="text-sm font-medium text-primary">View all →</Link>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {topRanked.map((r, i) => (
                <Card key={r.id} className="text-center">
                  <div className="mb-2 text-sm font-bold text-brand-600">#{r.rank ?? i + 1}</div>
                  <div className="flex justify-center"><Avatar name={`${r.player.firstName} ${r.player.lastName}`} src={r.player.photoUrl} size={56} /></div>
                  <p className="mt-2 font-semibold">{r.player.firstName} {r.player.lastName}</p>
                  <p className="text-xs text-muted">{r.player.category ?? "—"}</p>
                  <p className="mt-1 text-sm font-bold text-primary">{Math.round(r.score)} pts</p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Events + News */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2">
        <div>
          <h2 className="mb-6 text-2xl font-bold">Upcoming Events</h2>
          <div className="space-y-4">
            {events.length === 0 ? <p className="text-muted">No upcoming events.</p> : events.map((e) => (
              <Card key={e.id}>
                <p className="text-xs font-semibold uppercase text-brand-600">{EVENT_TYPE_LABELS[e.type]}</p>
                <Link href={`/events/${e.slug}`} className="mt-1 block text-lg font-semibold hover:text-primary">{e.title}</Link>
                <p className="mt-1 text-sm text-muted">{formatDate(e.startDate)} · {e.venue ?? "TBA"}</p>
              </Card>
            ))}
          </div>
        </div>
        <div>
          <h2 className="mb-6 text-2xl font-bold">Latest News</h2>
          <div className="space-y-4">
            {news.length === 0 ? <p className="text-muted">No news yet.</p> : news.map((n) => (
              <Card key={n.id}>
                <Link href={`/news/${n.slug}`} className="text-lg font-semibold hover:text-primary">{n.title}</Link>
                {n.excerpt && <p className="mt-1 text-sm text-muted">{n.excerpt}</p>}
                <p className="mt-2 text-xs text-muted">{formatDate(n.publishedAt)}</p>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-brand-700 py-16 text-center text-white">
        <div className="mx-auto max-w-2xl px-4">
          <h2 className="text-3xl font-bold">Ready to start your cricket journey?</h2>
          <p className="mt-3 text-brand-100">Register for a trial or talk to our coaches today.</p>
          <div className="mt-6"><LinkButton href="/contact" className="bg-white text-brand-700 hover:bg-brand-50">Get Started</LinkButton></div>
        </div>
      </section>
    </>
  );
}

export const dynamic = "force-dynamic";
