import { MODELS } from "@/lib/data/models";
import type { LineAnalysis, WorkloadAnalysis } from "@/lib/engine/levers";
import type { WorkloadLine } from "@/lib/engine/types";
import { money, moneyRounded } from "@/lib/format";

const name = (id: string | null) =>
  (id && MODELS.find((m) => m.id === id)?.displayName) || id || "";

/** One sentence on the biggest change for this line. */
function reason(line: LineAnalysis): string {
  const biggest = [...line.steps].filter((s) => s.applied).sort((a, b) => b.saving - a.saving)[0];
  if (!biggest) return "Already as cheap as it gets for the quality you need.";
  switch (biggest.lever) {
    case "downgrade":
      return `${name(line.recommendedModelId)} meets your quality bar for this task at a lower price.`;
    case "routing":
      return `Most savings come from sending easy requests to ${name(line.routedModelId)}.`;
    case "caching":
      return "Most savings come from caching the part of the prompt you send every time.";
    case "batch":
      return "Most savings come from sending work that can wait to the batch API.";
    case "committed":
      return "Your model choice is already efficient; the remaining saving is Meterline's committed-capacity discount.";
  }
}

export function Results({ analysis, lines }: { analysis: WorkloadAnalysis; lines: WorkloadLine[] }) {
  if (analysis.currentMonthly === 0) {
    return <p className="results-empty">Add some requests to see what they cost.</p>;
  }
  const label = (id: string) => lines.find((l) => l.id === id)?.label ?? id;

  return (
    <div className="results">
      <dl className="results-headline">
        <div>
          <dt>You spend now</dt>
          <dd>{moneyRounded(analysis.currentMonthly)} a month</dd>
        </div>
        <div>
          <dt>You could spend</dt>
          <dd>{moneyRounded(analysis.optimisedMonthly)} a month</dd>
        </div>
        <div className="results-saving">
          <dt>You&apos;d save</dt>
          <dd>
            <mark>{moneyRounded(analysis.annualSaving)} a year</mark>
          </dd>
        </div>
      </dl>

      {analysis.monthlySaving < 50 && (
        <p className="results-note">
          Your setup is already efficient: there&apos;s less than $50 a month to save. We won&apos;t
          invent savings that aren&apos;t there.
        </p>
      )}
      {analysis.monthlySaving > 1000 && (
        <p className="results-note">
          At this size, Meterline&apos;s committed capacity can capture more of this saving for
          you.
        </p>
      )}

      <ul className="results-lines">
        {analysis.lines.map((l) => (
          <li key={l.lineId}>
            <p className="results-line-title">{label(l.lineId)}</p>
            <p className="results-line-change">
              {name(l.currentModelId)}, {money(l.currentCost)}
              <span aria-hidden="true"> → </span>
              <span className="sr-only"> becomes </span>
              {name(l.recommendedModelId)}, {money(l.optimisedCost)}
            </p>
            <p className="results-line-reason">{reason(l)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
