import type { Metadata } from "next";
import Link from "next/link";
import { Calculator } from "@/components/Calculator";

export const metadata: Metadata = {
  title: "Audit your LLM bill | Overspend",
  description:
    "Describe each LLM workload and see what it should cost: cheaper models, caching, batch pricing and routing, line by line.",
};

export default function AuditPage() {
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
        </nav>
      </header>
      <main id="main" className="wrap audit">
        <h1 className="audit-title">Audit your LLM bill</h1>
        <p className="lede">
          Describe your workloads in plain English, or add one line per task below. Your draft stays
          in this browser until you choose to save or share a report.
        </p>
        <Calculator />
      </main>
    </>
  );
}
