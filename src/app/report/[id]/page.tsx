import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { CopyLinkButton } from "@/components/CopyLinkButton";
import { Results } from "@/components/Results";
import { getPublicReport } from "@/lib/db/store";
import { moneyRounded } from "@/lib/format";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report) {
    return { title: "Report not found | Overspend" };
  }
  const annual = moneyRounded(report.analysis.annualSaving);
  const current = moneyRounded(report.analysis.currentMonthly);
  const optimised = moneyRounded(report.analysis.optimisedMonthly);
  return {
    title: `Save ${annual}/year — LLM cost audit | Overspend`,
    description: `Current spend ${current}/month → optimised ${optimised}/month across ${report.lines.length} workload${report.lines.length === 1 ? "" : "s"}. Prices checked ${report.pricesCheckedOn}.`,
    openGraph: {
      title: `Save ${annual}/year on LLM API costs`,
      description: `${current}/month → ${optimised}/month. Shared Overspend audit (no personal details included).`,
      type: "article",
    },
  };
}

async function ReportBody({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getPublicReport(id);
  if (!report) notFound();

  const dateLabel = new Intl.DateTimeFormat("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  }).format(new Date(report.createdAt));

  return (
    <article className="report-card">
      <div className="report-head">
        <div>
          <p className="report-meta">
            Shared audit · {dateLabel} · Prices checked {report.pricesCheckedOn}
          </p>
          <p className="hint">
            Personal details (email and company name) are removed from shared reports.
          </p>
        </div>
        <div className="report-actions">
          <CopyLinkButton />
          <Link href="/audit" className="button button-compact">
            Run your own audit
          </Link>
        </div>
      </div>

      <Results
        analysis={report.analysis}
        lines={report.lines}
        pricesCheckedOn={report.pricesCheckedOn}
      />
    </article>
  );
}

export default function SharedReportPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="site-header wrap">
        <Link href="/" className="wordmark" aria-label="Overspend home">
          Overspend
        </Link>
        <nav aria-label="Primary">
          <Link href="/audit">Audit your bill</Link>
        </nav>
      </header>
      <main id="main" className="wrap audit">
        <h1 className="audit-title">Shared LLM cost audit</h1>
        <Suspense fallback={<p className="results-empty">Loading report…</p>}>
          <ReportBody params={params} />
        </Suspense>
      </main>
    </>
  );
}
