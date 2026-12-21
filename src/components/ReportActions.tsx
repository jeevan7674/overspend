"use client";

import { useState } from "react";
import { MODELS } from "@/lib/data/models";
import { LEVER_ORDER, type Lever, type WorkloadAnalysis } from "@/lib/engine/levers";
import type { WorkloadLine } from "@/lib/engine/types";
import { moneyRounded } from "@/lib/format";

const LEVER_LABEL: Record<Lever, string> = {
  downgrade: "Cheaper model",
  routing: "Route easy traffic",
  caching: "Prompt caching",
  batch: "Batch pricing",
  committed: "Meterline 20% committed discount",
};

const modelName = (id: string) => MODELS.find((m) => m.id === id)?.displayName ?? id;

function buildMemo(
  analysis: WorkloadAnalysis,
  lines: WorkloadLine[],
  pricesCheckedOn: string,
): string {
  const pct =
    analysis.currentMonthly > 0
      ? Math.round((analysis.monthlySaving / analysis.currentMonthly) * 100)
      : 0;
  const label = (id: string) => lines.find((l) => l.id === id)?.label ?? id;

  const leverLines = LEVER_ORDER.filter((l) => analysis.savingByLever[l] > 0.5).map(
    (l) => `- ${LEVER_LABEL[l]}: -${moneyRounded(analysis.savingByLever[l])}/mo`,
  );

  const itemLines = analysis.lines.map(
    (l) =>
      `- **${label(l.lineId)}**: ${modelName(l.currentModelId)} (${moneyRounded(l.currentCost)}/mo) -> ${modelName(l.recommendedModelId)} (${moneyRounded(l.optimisedCost)}/mo)`,
  );

  return [
    `## LLM API Cost Audit (Overspend)`,
    ``,
    `- **Current spend:** ${moneyRounded(analysis.currentMonthly)}/month`,
    `- **Optimised spend:** ${moneyRounded(analysis.optimisedMonthly)}/month`,
    `- **Estimated saving:** ${moneyRounded(analysis.annualSaving)}/year (${pct}% reduction)`,
    ``,
    `### Savings by lever (non-overlapping)`,
    ...(leverLines.length > 0 ? leverLines : [`- No additional savings found.`]),
    ``,
    `### Line-by-line changes`,
    ...itemLines,
    ``,
    `_Official list prices checked ${pricesCheckedOn}. Computed deterministically with no AI in the maths. No personal details included._`,
  ].join("\n");
}

export function ReportActions({
  analysis,
  lines,
  pricesCheckedOn,
}: {
  analysis: WorkloadAnalysis;
  lines: WorkloadLine[];
  pricesCheckedOn: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(buildMemo(analysis, lines, pricesCheckedOn));
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Clipboard unavailable.
    }
  };

  return (
    <div className="report-export-actions no-print">
      <button type="button" className="button-inline" onClick={handleCopy}>
        {copied ? "Copied memo!" : "Copy CFO / Slack memo"}
      </button>
      <button
        type="button"
        className="button-inline button-inline-outline"
        onClick={() => window.print()}
      >
        Print / Save PDF
      </button>
    </div>
  );
}
