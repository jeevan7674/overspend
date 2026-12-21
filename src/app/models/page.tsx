import type { Metadata } from "next";
import Link from "next/link";
import { ModelsExplorer } from "@/components/ModelsExplorer";

export const metadata: Metadata = {
  title: "Models, prices & quality tiers | Overspend",
  description:
    "Browse official API prices, prompt caching rates, batch discounts, and task quality tiers for 25 models across 6 providers.",
};

export default function ModelsPage() {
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
          <Link href="/audit">Audit my bill</Link>
        </nav>
      </header>
      <main id="main" className="wrap audit">
        <h1 className="audit-title">Models, prices &amp; tiers</h1>
        <p className="lede">
          Every model Overspend evaluates — official list prices per 1M tokens, prompt caching
          rates, batch discounts, and benchmark-backed quality tiers.
        </p>
        <ModelsExplorer />
      </main>
    </>
  );
}
