import { LEVER_ORDER, type Lever, type WorkloadAnalysis } from "@/lib/engine/levers";
import { moneyRounded } from "@/lib/format";

const LEVER_LABELS: Record<Lever, string> = {
  downgrade: "Cheaper model",
  routing: "Route easy traffic",
  caching: "Prompt caching",
  batch: "Batch pricing",
  committed: "Meterline 20% discount",
};

/**
 * Accessible horizontal waterfall/bar chart built with pure HTML & CSS (no JS
 * charting bundle). Shows how each non-overlapping lever contributes to the
 * monthly saving and what remains on the optimised bill.
 */
export function LeverChart({ analysis }: { analysis: WorkloadAnalysis }) {
  const total = analysis.currentMonthly;
  if (total <= 0) return null;

  const pct = (amount: number) => Math.max(0, Math.min(100, (amount / total) * 100));

  const rows = LEVER_ORDER.reduce<
    { lever: Lever; label: string; saving: number; offsetPct: number; widthPct: number; remaining: number }[]
  >((acc, lever) => {
    const prev = acc.length > 0 ? acc[acc.length - 1].remaining : total;
    const saving = analysis.savingByLever[lever];
    const end = Math.max(0, prev - saving);
    acc.push({
      lever,
      label: LEVER_LABELS[lever],
      saving,
      offsetPct: pct(end),
      widthPct: saving > 0 ? Math.max(1.5, pct(saving)) : 0,
      remaining: end,
    });
    return acc;
  }, []);

  return (
    <section className="lever-chart" aria-labelledby="lever-chart-title">
      <h3 id="lever-chart-title">Where the monthly saving comes from</h3>
      <p className="chart-caption">
        Applied in fixed order so no saving is counted twice.
      </p>

      <ol className="chart-bars">
        <li className="chart-row">
          <span className="chart-label">Current bill</span>
          <span className="chart-track" aria-hidden="true">
            <span className="chart-bar chart-bar-current" style={{ width: "100%" }} />
          </span>
          <span className="chart-value">{moneyRounded(total)}</span>
        </li>

        {rows.map((r) => (
          <li key={r.lever} className={r.saving > 0 ? "chart-row" : "chart-row chart-row-zero"}>
            <span className="chart-label">{r.label}</span>
            <span className="chart-track" aria-hidden="true">
              {r.saving > 0 && (
                <span
                  className="chart-bar chart-bar-saving"
                  style={{ left: `${r.offsetPct}%`, width: `${r.widthPct}%` }}
                />
              )}
            </span>
            <span className="chart-value">
              {r.saving > 0 ? `−${moneyRounded(r.saving)}` : "$0"}
            </span>
          </li>
        ))}

        <li className="chart-row chart-row-final">
          <span className="chart-label">Optimised bill</span>
          <span className="chart-track" aria-hidden="true">
            <span
              className="chart-bar chart-bar-final"
              style={{ width: `${Math.max(analysis.optimisedMonthly > 0 ? 1.5 : 0, pct(analysis.optimisedMonthly))}%` }}
            />
          </span>
          <span className="chart-value">{moneyRounded(analysis.optimisedMonthly)}</span>
        </li>
      </ol>
    </section>
  );
}
