import { MODELS, PRICES_CHECKED_ON } from "@/lib/data/models";
import { COMMITTED_CAPACITY_DISCOUNT } from "@/lib/engine/assumptions";
import type { LeverStep, LineAnalysis, WorkloadAnalysis } from "@/lib/engine/levers";
import type { WorkloadLine } from "@/lib/engine/types";
import { count, money, moneyRounded } from "@/lib/format";

const modelName = (id: string) => MODELS.find((m) => m.id === id)?.displayName ?? id;
const pct = (share: number) => `${Math.round(share * 100)}%`;

/** Short margin note for an applied lever, written like an auditor's correction. */
function noteFor(step: LeverStep, line: LineAnalysis, input: WorkloadLine): string {
  switch (step.lever) {
    case "downgrade":
      return `Switch to ${modelName(line.recommendedModelId)}`;
    case "routing":
      return `Send ${pct(line.routedShare)} of easy requests to ${modelName(line.routedModelId ?? "")}`;
    case "caching":
      return `Cache the repeated ${pct(input.cachedPrefixShare)} of each prompt`;
    case "batch":
      return input.batchableShare >= 1
        ? "Run it all through the batch API"
        : `Batch the ${pct(input.batchableShare)} that can wait`;
    case "committed":
      return `Meterline committed capacity, ${pct(COMMITTED_CAPACITY_DISCOUNT)} off`;
  }
}

const checkedOn = new Date(`${PRICES_CHECKED_ON}T00:00:00Z`).toLocaleDateString("en-GB", {
  day: "numeric",
  month: "short",
  year: "numeric",
  timeZone: "UTC",
});

interface Props {
  workload: WorkloadLine[];
  analysis: WorkloadAnalysis;
}

/**
 * The landing page's centrepiece: a monthly LLM bill, marked up by an auditor.
 * Overpriced amounts are <del>, corrections are <ins>, and each applied lever
 * is a margin note with its saving.
 */
export function AuditedBill({ workload, analysis }: Props) {
  return (
    <figure className="bill" aria-labelledby="bill-caption">
      <div className="bill-head">
        <p className="bill-title">Monthly LLM API bill</p>
        <p className="bill-meta">Example team, prices checked {checkedOn}</p>
      </div>

      <ul className="bill-lines">
        {analysis.lines.map((line, i) => {
          const input = workload.find((w) => w.id === line.lineId)!;
          const applied = line.steps.filter((s) => s.applied);
          return (
            <li key={line.lineId} className="bill-line" style={{ "--i": i } as React.CSSProperties}>
              <div className="bill-row">
                <div>
                  <p className="bill-item">{input.label}</p>
                  <p className="bill-detail">
                    {modelName(input.modelId)}, {count(input.requestsPerMonth)} requests a month
                  </p>
                </div>
                <p className="bill-amounts">
                  <del>
                    <span className="sr-only">was </span>
                    {money(line.currentCost)}
                  </del>
                  <ins>
                    <span className="sr-only">now </span>
                    {money(line.optimisedCost)}
                  </ins>
                </p>
              </div>
              {applied.length > 0 && (
                <ul className="bill-notes" aria-label={`Changes for ${input.label}`}>
                  {applied.map((s) => (
                    <li key={s.lever}>
                      <span>{noteFor(s, line, input)}</span>
                      <span className="bill-note-saving">−{money(s.saving)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>

      <div className="bill-total">
        <p>Total per month</p>
        <p className="bill-amounts">
          <del>
            <span className="sr-only">was </span>
            {money(analysis.currentMonthly)}
          </del>
          <ins>
            <span className="sr-only">now </span>
            {money(analysis.optimisedMonthly)}
          </ins>
        </p>
      </div>

      <p className="bill-saving">
        <mark>
          Overspending by {moneyRounded(analysis.monthlySaving)} a month. That&apos;s{" "}
          {moneyRounded(analysis.annualSaving)} a year.
        </mark>
      </p>

      <figcaption id="bill-caption" className="bill-caption">
        Calculated by the same engine as the calculator, from official list prices. No
        AI was used for any of these numbers.
      </figcaption>
    </figure>
  );
}
