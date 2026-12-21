import { MODELS, PRICES_CHECKED_ON } from "@/lib/data/models";
import {
  GEMINI_FLASH_ID,
  isClaude47Plus,
  PROJECTED_2027_DATE,
  withProjected2027Pricing,
} from "@/lib/data/pricing-alerts";
import { TIERS } from "@/lib/data/tiers";
import {
  analyseWorkload,
  type AnalysisOptions,
  type Lever,
  type LineAnalysis,
  type WorkloadAnalysis,
} from "@/lib/engine/levers";
import type { WorkloadLine } from "@/lib/engine/types";
import { money, moneyRounded } from "@/lib/format";
import { LeverChart } from "./LeverChart";
import { ReportActions } from "./ReportActions";

const CATALOG = { models: MODELS, tiers: TIERS };

const name = (id: string | null) =>
  (id && MODELS.find((m) => m.id === id)?.displayName) || id || "";

const TIER_LABEL: Record<number, string> = {
  1: "Tier 1 · Frontier",
  2: "Tier 2 · Mid-tier",
  3: "Tier 3 · Budget",
};

const EFFORT_TAG: Record<Lever, string> = {
  downgrade: "5 min · model swap",
  routing: "1–2 days · small-model router",
  caching: "1 hr · put fixed prefix first",
  batch: "1 day · async batch endpoint",
  committed: "Contract · Meterline committed",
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
  options,
  usingProjected2027 = false,
}: {
  analysis: WorkloadAnalysis;
  lines: WorkloadLine[];
  pricesCheckedOn?: string;
  options?: AnalysisOptions;
  usingProjected2027?: boolean;
}) {
  if (analysis.currentMonthly === 0) {
    return <p className="results-empty">Add some requests to see what they cost.</p>;
  }
  const label = (id: string) => lines.find((l) => l.id === id)?.label ?? id;
  const savedPct = Math.round((analysis.monthlySaving / analysis.currentMonthly) * 100);

  // Check for the upcoming Jan 1, 2027 Gemini 3.8 Flash price doubling.
  const usesGeminiFlash = analysis.lines.some(
    (l) =>
      l.currentModelId === GEMINI_FLASH_ID ||
      l.recommendedModelId === GEMINI_FLASH_ID ||
      l.routedModelId === GEMINI_FLASH_ID,
  );
  const projected2027 =
    usesGeminiFlash && !usingProjected2027
      ? analyseWorkload(lines, withProjected2027Pricing(CATALOG), options)
      : null;

  // Check if any line touches a Claude 4.7+ model (tokenizer overhead caveat).
  const touchesClaude47 = analysis.lines.some(
    (l) => isClaude47Plus(l.currentModelId) || isClaude47Plus(l.recommendedModelId),
  );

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
            {savedPct > 0 && <span className="saving-pct"> ({savedPct}% lower)</span>}
          </dd>
        </div>
      </dl>

      <ReportActions analysis={analysis} lines={lines} pricesCheckedOn={pricesCheckedOn} />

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

      {usingProjected2027 && (
        <p className="alert-banner alert-2027">
          <strong>Showing projected {PROJECTED_2027_DATE} pricing:</strong> Gemini 3.8 Flash is
          priced at $1.50 / $7.50 per 1M tokens (post-intro rate).
        </p>
      )}

      {projected2027 && Math.abs(projected2027.optimisedMonthly - analysis.optimisedMonthly) >= 1 && (
        <p className="alert-banner alert-2027">
          <strong>Jan 1, 2027 price alert:</strong> Gemini 3.8 Flash intro pricing ends Dec 31,
          2026 and doubles on {PROJECTED_2027_DATE}. On that rate, your optimised bill moves from{" "}
          <strong>{moneyRounded(analysis.optimisedMonthly)}</strong> to{" "}
          <strong>{moneyRounded(projected2027.optimisedMonthly)}/mo</strong> (annual saving:{" "}
          {moneyRounded(projected2027.annualSaving)}).
        </p>
      )}

      {touchesClaude47 && !options?.adjustClaudeTokenizer && (
        <p className="alert-banner alert-tokenizer">
          <strong>Tokenizer note:</strong> Claude 4.7+ models count ~30% more tokens for the same
          text. Toggle &ldquo;Adjust Claude 4.7+ tokenizer&rdquo; under assumptions to test that
          impact.
        </p>
      )}

      <LeverChart analysis={analysis} />

      <ul className="results-lines">
        {analysis.lines.map((l) => {
          const appliedSteps = l.steps.filter((s) => s.applied);
          return (
            <li key={l.lineId}>
              <p className="results-line-title">{label(l.lineId)}</p>
              <p className="results-line-change">
                {name(l.currentModelId)}, {money(l.currentCost)}
                <span aria-hidden="true"> → </span>
                <span className="sr-only"> becomes </span>
                {name(l.recommendedModelId)}, {money(l.optimisedCost)}
              </p>
              <p className="results-line-reason">{reason(l)}</p>

              {appliedSteps.length > 0 && (
                <ul className="effort-tags" aria-label={`Implementation steps for ${label(l.lineId)}`}>
                  {appliedSteps.map((s) => (
                    <li key={s.lever} className="effort-pill">
                      {EFFORT_TAG[s.lever]} (−{moneyRounded(s.saving)})
                    </li>
                  ))}
                </ul>
              )}

              {l.topOptions.length > 0 && (
                <div className="top-options">
                  <p className="top-options-label">
                    Top 3 models meeting your quality bar (list cost/mo):
                  </p>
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
          );
        })}
      </ul>

      <p className="results-source-note">
        List prices checked {pricesCheckedOn} on each provider&apos;s official pricing page. Every
        recommendation is computed deterministically — no AI runs in the maths.
      </p>
    </div>
  );
}
