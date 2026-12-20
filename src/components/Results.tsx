import { MODELS, PRICES_CHECKED_ON } from "@/lib/data/models";
import type { LineAnalysis, WorkloadAnalysis } from "@/lib/engine/levers";
import type { WorkloadLine } from "@/lib/engine/types";
import { money, moneyRounded } from "@/lib/format";
import { LeverChart } from "./LeverChart";

const name = (id: string | null) =>
  (id && MODELS.find((m) => m.id === id)?.displayName) || id || "";

const TIER_LABEL: Record<number, string> = {
  1: "Tier 1 · Frontier",
  2: "Tier 2 · Mid-tier",
  3: "Tier 3 · Budget",
};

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

export function Results({
  analysis,
  lines,
  pricesCheckedOn = PRICES_CHECKED_ON,
}: {
  analysis: WorkloadAnalysis;
  lines: WorkloadLine[];
  pricesCheckedOn?: string;
}) {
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

      <LeverChart analysis={analysis} />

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

            {l.topOptions.length > 0 && (
              <div className="top-options">
                <p className="top-options-label">Top 3 models meeting your quality bar (list cost/mo):</p>
                <ol className="top-options-list">
                  {l.topOptions.map((opt) => {
                    const isPicked = opt.modelId === l.recommendedModelId;
                    return (
                      <li key={opt.modelId} className={isPicked ? "opt-picked" : undefined}>
                        <span>
                          {opt.displayName}
                          {opt.tier ? <span className="opt-tier"> {TIER_LABEL[opt.tier]}</span> : null}
                          {isPicked && <span className="opt-badge">Recommended</span>}
                        </span>
                        <span className="opt-cost">{money(opt.listCost)}</span>
                      </li>
                    );
                  })}
                </ol>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="results-source-note">
        List prices checked {pricesCheckedOn} on each provider&apos;s official pricing page. Every
        recommendation is computed deterministically — no AI runs in the maths.
      </p>
    </div>
  );
}
