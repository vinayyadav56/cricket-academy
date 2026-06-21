import Link from "next/link";
import { prisma, getAcademyId } from "@/lib/db";
import { Card, Avatar, LinkButton } from "@/components/ui";
import { HeroSlider } from "@/components/site/hero-slider";
import { Counter } from "@/components/site/counter";
import { TestimonialCarousel } from "@/components/site/testimonial-carousel";
import { YouTubeEmbed } from "@/components/site/youtube-embed";
import { Countdown } from "@/components/site/countdown";
import { OrganizationJsonLd } from "@/components/seo/json-ld";
import { buildMetadata } from "@/lib/seo";
import { formatDate, monthKey, monthLabel } from "@/lib/utils";
import { EVENT_TYPE_LABELS, AWARD_LABELS } from "@/lib/enums";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  return buildMetadata({ path: "/" });
}

const AWARD_ICONS: Record<string, string> = { PLAYER_OF_MONTH: "🏆", BEST_BATSMAN: "🏏", BEST_BOWLER: "🎯", BEST_ALL_ROUNDER: "⭐" };

export default async function HomePage() {
  let academyId: string | null = null;
  try { academyId = await getAcademyId(); } catch {}
  if (!academyId) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-24 text-center">
        <h1 className="text-3xl font-bold">Cricket Academy Platform</h1>
        <p className="mt-3 text-muted">The database hasn’t been seeded yet. Run <code>npm run db:seed</code>.</p>
      </section>
    );
  }

  const latestAward = await prisma.monthlyAward.findFirst({ where: { academyId }, orderBy: { periodKey: "desc" }, select: { periodKey: true } });
  const pk = monthKey();

  const [banners, players, coachesCount, matchesPlayed, achievementsCount, featured, monthlyAwards, upcoming, recent, achievements, videos, articles, testimonials, sponsors, events, facilities, coaches] = await Promise.all([
    prisma.banner.findMany({ where: { academyId, placement: "HOME_HERO", active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.player.count({ where: { academyId, status: "ACTIVE" } }),
    prisma.coach.count({ where: { academyId } }),
    prisma.match.count({ where: { academyId, status: "COMPLETED" } }),
    prisma.achievement.count({ where: { academyId } }),
    prisma.player.findMany({ where: { academyId, isFeatured: true }, take: 5, include: { careerStats: true } }),
    latestAward ? prisma.monthlyAward.findMany({ where: { academyId, periodKey: latestAward.periodKey, category: { in: ["PLAYER_OF_MONTH", "BEST_BATSMAN", "BEST_BOWLER", "BEST_ALL_ROUNDER"] } }, include: { player: { select: { firstName: true, lastName: true, photoUrl: true, category: true } } } }) : Promise.resolve([]),
    prisma.match.findMany({ where: { academyId, status: { in: ["SCHEDULED", "LIVE"] } }, orderBy: { scheduledAt: "asc" }, take: 3, include: { homeTeam: { select: { name: true } } } }),
    prisma.match.findMany({ where: { academyId, status: "COMPLETED" }, orderBy: { endedAt: "desc" }, take: 3, include: { homeTeam: { select: { name: true } } } }),
    prisma.achievement.findMany({ where: { academyId }, orderBy: [{ year: "desc" }, { sortOrder: "asc" }], take: 6 }),
    prisma.featuredVideo.findMany({ where: { academyId, active: true }, orderBy: { sortOrder: "asc" }, take: 3 }),
    prisma.newsPost.findMany({ where: { academyId, status: "PUBLISHED" }, orderBy: { publishedAt: "desc" }, take: 3 }),
    prisma.testimonial.findMany({ where: { academyId, active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.sponsor.findMany({ where: { academyId, active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.event.findMany({ where: { academyId, status: { in: ["UPCOMING", "OPEN"] } }, orderBy: { startDate: "asc" }, take: 3 }),
    prisma.facility.findMany({ where: { academyId, active: true }, orderBy: { sortOrder: "asc" }, take: 6 }),
    prisma.coach.findMany({ where: { academyId }, take: 4, include: { user: { select: { name: true } } } }),
  ]);

  // Fallback featured = top ranked
  let featuredList: { id: string; firstName: string; lastName: string; photoUrl: string | null; category: string | null; runs: number; wickets: number }[] =
    featured.map((p) => ({ id: p.id, firstName: p.firstName, lastName: p.lastName, photoUrl: p.photoUrl, category: p.category, runs: p.careerStats?.runs ?? 0, wickets: p.careerStats?.wickets ?? 0 }));
  if (featuredList.length === 0) {
    const top = await prisma.rankingScore.findMany({ where: { academyId, period: "MONTHLY", periodKey: pk, category: "OVERALL" }, orderBy: { rank: "asc" }, take: 4, include: { player: { include: { careerStats: true } } } });
    featuredList = top.map((r) => ({ id: r.player.id, firstName: r.player.firstName, lastName: r.player.lastName, photoUrl: r.player.photoUrl, category: r.player.category, runs: r.player.careerStats?.runs ?? 0, wickets: r.player.careerStats?.wickets ?? 0 }));
  }

  const slides = banners.length ? banners : [{ id: "default", title: "Where future cricket stars are made.", subtitle: "Premier Cricket Academy", imageUrl: null, linkUrl: null }];

  return (
    <>
      <OrganizationJsonLd />
      <HeroSlider slides={slides} />

      {/* Stats */}
      <section className="border-b border-line bg-surface">
        <div className="mx-auto grid max-w-6xl grid-cols-2 gap-6 px-4 py-10 lg:grid-cols-5">
          <Counter value={players} label="Active Players" />
          <Counter value={coachesCount} label="Expert Coaches" />
          <Counter value={matchesPlayed} label="Matches Played" />
          <Counter value={achievementsCount} label="Trophies & Honours" />
          <Counter value={12} label="Years of Excellence" />
        </div>
      </section>

      {/* Awards of the month */}
      {monthlyAwards.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl font-bold">Stars of {monthLabel(latestAward!.periodKey)}</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {monthlyAwards.map((a) => (
              <Card key={a.id} className="text-center">
                <div className="text-4xl">{AWARD_ICONS[a.category] ?? "🏅"}</div>
                <p className="mt-2 text-xs font-semibold uppercase text-amber-600">{AWARD_LABELS[a.category]}</p>
                <div className="mt-2 flex justify-center"><Avatar name={`${a.player.firstName} ${a.player.lastName}`} src={a.player.photoUrl} size={64} /></div>
                <p className="mt-2 font-semibold">{a.player.firstName} {a.player.lastName}</p>
                <p className="text-xs text-muted">{a.player.category ?? "—"}</p>
              </Card>
            ))}
          </div>
        </section>
      )}

      {/* Featured players */}
      {featuredList.length > 0 && (
        <section className="bg-surface-2 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center justify-between"><h2 className="text-3xl font-bold">Featured Players</h2><Link href="/rankings" className="text-sm font-medium text-primary">All rankings →</Link></div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {featuredList.map((p) => (
                <Card key={p.id} className="text-center">
                  <div className="flex justify-center"><Avatar name={`${p.firstName} ${p.lastName}`} src={p.photoUrl} size={64} /></div>
                  <p className="mt-2 font-semibold">{p.firstName} {p.lastName}</p>
                  <p className="text-xs text-muted">{p.category ?? "—"}</p>
                  <p className="mt-1 text-sm font-medium text-primary">{p.runs} runs · {p.wickets} wkts</p>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Matches */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-16 lg:grid-cols-2">
        <div>
          <div className="mb-6 flex items-center justify-between"><h2 className="text-2xl font-bold">Upcoming Matches</h2><Link href="/matches" className="text-sm text-primary">All →</Link></div>
          <div className="space-y-3">
            {upcoming.length === 0 ? <p className="text-muted">No upcoming matches.</p> : upcoming.map((m) => (
              <Card key={m.id}><p className="font-semibold">{m.title}</p><p className="text-sm text-muted">{formatDate(m.scheduledAt)} · {m.venue ?? "TBA"}</p></Card>
            ))}
          </div>
        </div>
        <div>
          <div className="mb-6 flex items-center justify-between"><h2 className="text-2xl font-bold">Recent Results</h2><Link href="/matches" className="text-sm text-primary">All →</Link></div>
          <div className="space-y-3">
            {recent.length === 0 ? <p className="text-muted">No results yet.</p> : recent.map((m) => (
              <Card key={m.id}><Link href={`/matches/${m.id}`} className="font-semibold hover:text-primary">{m.title}</Link><p className="text-sm text-muted">{m.resultText ?? "Completed"}</p></Card>
            ))}
          </div>
        </div>
      </section>

      {/* Achievements */}
      {achievements.length > 0 && (
        <section className="bg-brand-700 py-16 text-white">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-3xl font-bold">Academy Achievements</h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {achievements.map((a) => (
                <div key={a.id} className="rounded-xl bg-white/10 p-5">
                  <p className="text-lg font-semibold">🏆 {a.title}</p>
                  <p className="text-sm text-brand-100">{[a.level, a.year].filter(Boolean).join(" · ")}</p>
                  {a.description && <p className="mt-1 text-sm text-brand-100">{a.description}</p>}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Videos */}
      {videos.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-3xl font-bold">Featured Videos</h2>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {videos.map((v) => <YouTubeEmbed key={v.id} url={v.youtubeUrl} title={v.title} />)}
          </div>
        </section>
      )}

      {/* Events with countdown */}
      {events.length > 0 && (
        <section className="bg-surface-2 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <h2 className="text-3xl font-bold">Upcoming Events</h2>
            <div className="mt-8 grid gap-6 md:grid-cols-3">
              {events.map((e) => (
                <Card key={e.id}>
                  <p className="text-xs font-semibold uppercase text-brand-600">{EVENT_TYPE_LABELS[e.type]}</p>
                  <Link href={`/events/${e.slug}`} className="mt-1 block text-lg font-semibold hover:text-primary">{e.title}</Link>
                  <p className="mt-1 text-sm text-muted">{formatDate(e.startDate)}</p>
                  <div className="mt-3"><Countdown to={e.startDate.toISOString()} /></div>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Facilities */}
      {facilities.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl font-bold">World-Class Facilities</h2>
          <div className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {facilities.map((f) => (
              <Card key={f.id}><div className="text-3xl">{f.icon ?? "🏟️"}</div><h3 className="mt-2 font-semibold">{f.name}</h3><p className="mt-1 text-sm text-muted">{f.description}</p></Card>
            ))}
          </div>
        </section>
      )}

      {/* News + Blog */}
      <section className="bg-surface-2 py-16">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex items-center justify-between"><h2 className="text-3xl font-bold">Latest News</h2><Link href="/news" className="text-sm text-primary">All news →</Link></div>
          <div className="mt-8 grid gap-6 md:grid-cols-3">
            {articles.length === 0 ? <p className="text-muted">No news yet.</p> : articles.map((n) => (
              <Card key={n.id}><Link href={`/${n.type === "BLOG" ? "blog" : "news"}/${n.slug}`} className="text-lg font-semibold hover:text-primary">{n.title}</Link>{n.excerpt && <p className="mt-1 text-sm text-muted">{n.excerpt}</p>}<p className="mt-2 text-xs text-muted">{formatDate(n.publishedAt)}</p></Card>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      {testimonials.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl font-bold">What Parents &amp; Players Say</h2>
          <div className="mt-10"><TestimonialCarousel items={testimonials} /></div>
        </section>
      )}

      {/* Coaches preview */}
      {coaches.length > 0 && (
        <section className="bg-surface-2 py-16">
          <div className="mx-auto max-w-6xl px-4">
            <div className="flex items-center justify-between"><h2 className="text-3xl font-bold">Our Coaches</h2><Link href="/coaches" className="text-sm text-primary">Meet the team →</Link></div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {coaches.map((c) => (
                <Card key={c.id} className="text-center"><div className="flex justify-center"><Avatar name={c.user.name} src={c.photoUrl} size={64} /></div><p className="mt-2 font-semibold">{c.user.name}</p><p className="text-xs text-muted">{c.specialization ?? "Coach"}</p></Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* Sponsors */}
      {sponsors.length > 0 && (
        <section className="border-t border-line bg-surface py-12">
          <div className="mx-auto max-w-6xl px-4 text-center">
            <p className="mb-6 text-sm font-semibold uppercase tracking-wider text-muted">Our Sponsors &amp; Partners</p>
            <div className="flex flex-wrap items-center justify-center gap-8">
              {sponsors.map((s) => (
                s.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={s.id} src={s.logoUrl} alt={s.name} className="h-10 object-contain opacity-70 grayscale transition hover:opacity-100 hover:grayscale-0" />
                ) : <span key={s.id} className="text-lg font-semibold text-muted">{s.name}</span>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA */}
      <section className="bg-brand-700 py-16 text-center text-white">
        <div className="mx-auto max-w-2xl px-4">
          <h2 className="text-3xl font-bold">Ready to start your cricket journey?</h2>
          <p className="mt-3 text-brand-100">Register for a free trial or talk to our coaches today.</p>
          <div className="mt-6 flex justify-center gap-3">
            <LinkButton href="/join" className="bg-white text-brand-700 hover:bg-brand-50">Join the Academy</LinkButton>
            <Link href="/contact" className="rounded-lg border border-white/40 px-4 py-2 text-sm font-medium hover:bg-white/10">Contact Us</Link>
          </div>
        </div>
      </section>
    </>
  );
}
