export default function Home() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-24">
      <p className="text-sm font-semibold uppercase tracking-widest text-emerald-700">
        Overspend
      </p>
      <h1 className="text-4xl font-bold leading-tight text-zinc-900 sm:text-5xl">
        Find out how much you&apos;re overspending on LLM APIs.
      </h1>
      <p className="text-lg text-zinc-700">
        Describe your workload in plain English and get a line-by-line breakdown of
        cheaper models, prompt caching, batch pricing and routing, with every price
        linked to its source.
      </p>
      <p className="text-sm text-zinc-600">Under construction. Calculator coming soon.</p>
    </main>
  );
}
