import Link from "next/link";
import { AuditedBill } from "@/components/AuditedBill";
import { MODELS, PRICES_CHECKED_ON } from "@/lib/data/models";
import { EXAMPLE_WORKLOAD, exampleAnalysis } from "@/lib/example";

const REPO = "https://github.com/jeevan7674/overspend";

const CHECKS = [
  {
    title: "A cheaper model that still meets your bar",
    body: "For each task, we only suggest models rated at or above the quality you asked for, and we compare them on what they'd really cost you, caching included.",
  },
  {
    title: "Route the easy requests",
    body: "Most traffic isn't hard. A share of simple requests can go to a small model while the difficult ones stay where they are. The share we assume is shown in the report.",
  },
  {
    title: "Cache the prompt you send every time",
    body: "Long system prompts and shared context are billed again on every request unless they're cached. Cached input costs a fraction of normal input.",
  },
  {
    title: "Batch what can wait",
    body: "Overnight jobs and backfills don't need an answer in seconds. Most providers charge half for requests that can wait up to 24 hours.",
  },
  {
    title: "Commit to capacity",
    body: "Meterline buys capacity in bulk and passes on a discount, assumed here at 20% off list price, applied last, to what's left of the bill.",
  },
];

const PROVIDER_NAMES: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  open_weight_hosted: "Open-weight on Groq",
};

const FAQ = [
  {
    q: "Is my data stored?",
    a: "Not unless you save your report. You can run the audit without an account or an email. If you describe your workload in plain English, that text is sent to an AI model only to fill in the form, and isn't kept. If you save the report, we store your workload numbers and email; the shareable link shows models, volumes and savings, never your email or company name.",
  },
  {
    q: "How accurate is this?",
    a: "The prices are exact: each one is copied from the provider's official pricing page, with the date it was checked. The savings are estimates, because they depend on your real token counts, how often your cache is hit (we assume 90%) and how much traffic can be routed to a smaller model. Every assumption is shown next to the number it affects.",
  },
  {
    q: "How do you decide a cheaper model is good enough?",
    a: "Models are grouped into quality tiers for each kind of task, based on public benchmarks and leaderboards. You choose the quality you need, and we only suggest models in a tier that meets it. The tiers and their sources are public.",
  },
  {
    q: "Is any of this calculated by AI?",
    a: "No. AI is used in one place only: turning a plain-English description into form fields, which you review before anything is calculated. Every cost and saving comes from ordinary, tested code.",
  },
  {
    q: "Will I need to change my code?",
    a: "Usually a little. Switching model is often a one-line change, caching may need your prompt reordered so the fixed part comes first, and batch jobs use a different API endpoint. The report says which change each saving needs.",
  },
];

export default function Home() {
  const analysis = exampleAnalysis();
  const providers = Object.entries(
    MODELS.reduce<Record<string, number>>((acc, m) => {
      acc[m.provider] = (acc[m.provider] ?? 0) + 1;
      return acc;
    }, {}),
  );
  const checkedOn = new Date(`${PRICES_CHECKED_ON}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });

  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header wrap">
        <Link href="/" className="wordmark" aria-label="Overspend home">
          Overspend
        </Link>
        <nav className="header-nav" aria-label="Main">
          <Link href="/models">Models &amp; prices</Link>
          <a href="#prices">Where prices come from</a>
        </nav>
      </header>

      <main id="main">
        <section className="hero wrap" aria-labelledby="hero-title">
          <div className="hero-copy">
            <h1 id="hero-title">Find out what your LLM API bill should cost.</h1>
            <p className="lede">
              Describe your workload in plain English. Overspend checks cheaper models, prompt
              caching, batch pricing and routing, and shows every saving line by line.
            </p>
            <Link className="button" href="/audit">
              Audit my LLM bill
            </Link>
            <p className="fine">
              Free, no sign-up, about two minutes — or try a sample bill in one click.
            </p>
          </div>
          <AuditedBill workload={EXAMPLE_WORKLOAD} analysis={analysis} />
        </section>

        <section className="wrap" aria-label="Upcoming price change">
          <div className="price-alert-strip">
            <p>
              <strong>Heads up for Jan 1, 2027:</strong> Gemini 3.8 Flash&apos;s introductory rate
              doubles from $0.75/$3.75 to $1.50/$7.50 per 1M tokens. Preview 2027 pricing directly
              inside the calculator.
            </p>
            <Link href="/audit" className="text-link">
              Audit next month&apos;s bill
            </Link>
          </div>
        </section>

        <section className="checks wrap" aria-labelledby="checks-title">
          <h2 id="checks-title">Five checks, in the order that keeps the maths honest</h2>
          <p className="section-intro">
            Each check is measured on the bill left over by the one before it, so no saving is
            counted twice. Switch to a cheaper model first, and caching is priced on the new
            model, not the old one.
          </p>
          <ol className="check-list">
            {CHECKS.map((c) => (
              <li key={c.title}>
                <h3>{c.title}</h3>
                <p>{c.body}</p>
              </li>
            ))}
          </ol>
        </section>

        <section id="prices" className="prices wrap" aria-labelledby="prices-title">
          <div>
            <h2 id="prices-title">Every price has a source</h2>
            <p className="section-intro">
              {MODELS.length} models from {providers.length} providers, each copied from the
              provider&apos;s own pricing page and checked on {checkedOn}. If a price changes,
              you can see exactly which one we used.
            </p>
            <p>
              <Link className="text-link" href="/models">
                Explore all {MODELS.length} models &amp; tiers
              </Link>
              {" · "}
              <a className="text-link" href={`${REPO}/blob/main/PRICING_SOURCES.md`}>
                Read every price and its source
              </a>
            </p>
          </div>
          <ul className="provider-list">
            {providers.map(([p, n]) => (
              <li key={p}>
                <span>{PROVIDER_NAMES[p] ?? p}</span>
                <span className="provider-count">
                  {n} {n === 1 ? "model" : "models"}
                </span>
              </li>
            ))}
          </ul>
        </section>



        <section className="faq wrap" aria-labelledby="faq-title">
          <h2 id="faq-title">Questions</h2>
          <div className="faq-list">
            {FAQ.map((f) => (
              <details key={f.q}>
                <summary>{f.q}</summary>
                <p>{f.a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>

      <footer className="site-footer wrap">
        <p>
          Overspend is built for Meterline, a fictional company created for the Credex Web
          Development Intern assignment.
        </p>
        <a className="text-link" href={REPO}>
          Source code
        </a>
      </footer>
    </>
  );
}
