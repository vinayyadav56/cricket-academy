export function PageHero({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <section className="bg-brand-700 py-14 text-white">
      <div className="mx-auto max-w-6xl px-4">
        <h1 className="text-3xl font-bold sm:text-4xl">{title}</h1>
        {subtitle && <p className="mt-2 max-w-2xl text-brand-100">{subtitle}</p>}
      </div>
    </section>
  );
}
