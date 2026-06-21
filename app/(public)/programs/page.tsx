import { PageHero } from "@/components/site/page-hero";
import { Card } from "@/components/ui";

export const metadata = { title: "Coaching Programs" };

const PROGRAMS = [
  { t: "Junior Foundation (U10–U12)", d: "Fun-first introduction to cricket — basic batting, bowling and fielding technique, coordination and game awareness.", i: "🎯" },
  { t: "Development (U14)", d: "Building solid technical foundations, match temperament and fitness basics with regular practice matches.", i: "🏏" },
  { t: "Youth Academy (U16–U19)", d: "Advanced skills, specialist coaching, video & data analysis, strength & conditioning and competitive match exposure.", i: "📊" },
  { t: "Elite & Senior", d: "High-performance training, individualized plans, fitness science and a selection pathway to district & state cricket.", i: "🏆" },
  { t: "Personal Coaching", d: "One-on-one sessions with certified coaches tailored to your specific batting or bowling goals.", i: "🎓" },
  { t: "Holiday Camps", d: "Intensive summer and winter camps packed with skill clinics, matches and guest sessions.", i: "☀️" },
];

export default function ProgramsPage() {
  return (
    <>
      <PageHero title="Coaching Programs" subtitle="Structured cricket development for every age and skill level." />
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {PROGRAMS.map((p) => (
            <Card key={p.t}>
              <div className="text-3xl">{p.i}</div>
              <h3 className="mt-3 text-lg font-semibold">{p.t}</h3>
              <p className="mt-1 text-sm text-muted">{p.d}</p>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
