"use client";

import { LEVER_ORDER, type Lever } from "@/lib/engine/levers";

const LEVER_SHORT: Record<Lever, string> = {
  downgrade: "Cheaper model",
  routing: "Routing",
  caching: "Prompt caching",
  batch: "Batch pricing",
  committed: "Meterline 20%",
};

export interface CalculatorAssumptions {
  enabledLevers: Record<Lever, boolean>;
  cacheHitRatePct: number;
  useProjected2027: boolean;
  adjustClaudeTokenizer: boolean;
}

export const DEFAULT_CALCULATOR_ASSUMPTIONS: CalculatorAssumptions = {
  enabledLevers: {
    downgrade: true,
    routing: true,
    caching: true,
    batch: true,
    committed: true,
  },
  cacheHitRatePct: 90,
  useProjected2027: false,
  adjustClaudeTokenizer: false,
};

export function AssumptionsBar({
  value,
  onChange,
}: {
  value: CalculatorAssumptions;
  onChange: (next: CalculatorAssumptions) => void;
}) {
  const toggleLever = (lever: Lever) => {
    onChange({
      ...value,
      enabledLevers: { ...value.enabledLevers, [lever]: !value.enabledLevers[lever] },
    });
  };

  return (
    <details className="assumptions-panel">
      <summary>
        Adjust levers &amp; assumptions
        <span className="assumptions-summary-meta">
          {value.useProjected2027 ? " · Jan 2027 prices" : ""}
          {value.adjustClaudeTokenizer ? " · Claude +30% tokens" : ""}
          {value.cacheHitRatePct !== 90 ? ` · ${value.cacheHitRatePct}% cache hit` : ""}
        </span>
      </summary>

      <div className="assumptions-body">
        <div className="assumptions-group">
          <p className="assumptions-label">Savings levers to include</p>
          <div className="lever-toggles">
            {LEVER_ORDER.map((lever) => (
              <label key={lever} className="toggle-pill">
                <input
                  type="checkbox"
                  checked={value.enabledLevers[lever]}
                  onChange={() => toggleLever(lever)}
                />
                <span>{LEVER_SHORT[lever]}</span>
              </label>
            ))}
          </div>
        </div>

        <div className="assumptions-group">
          <label htmlFor="cache-hit-slider" className="assumptions-label">
            Prompt cache hit rate: <strong>{value.cacheHitRatePct}%</strong>
          </label>
          <input
            id="cache-hit-slider"
            type="range"
            min={0}
            max={100}
            step={5}
            value={value.cacheHitRatePct}
            onChange={(e) =>
              onChange({ ...value, cacheHitRatePct: Number(e.target.value) })
            }
          />
          <p className="hint">
            Default is 90% for steady traffic; lower this for bursty or long-tail prompts.
          </p>
        </div>

        <div className="assumptions-group assumptions-checks">
          <label className="check-row">
            <input
              type="checkbox"
              checked={value.useProjected2027}
              onChange={(e) =>
                onChange({ ...value, useProjected2027: e.target.checked })
              }
            />
            <span>
              <strong>Preview Jan 1, 2027 prices</strong> — doubles Gemini 3.8 Flash from
              $0.75/$3.75 to $1.50/$7.50 per 1M tokens.
            </span>
          </label>

          <label className="check-row">
            <input
              type="checkbox"
              checked={value.adjustClaudeTokenizer}
              onChange={(e) =>
                onChange({ ...value, adjustClaudeTokenizer: e.target.checked })
              }
            />
            <span>
              <strong>Adjust Claude 4.7+ tokenizer (+30% tokens)</strong> — accounts for newer
              Claude models counting ~30% more tokens for the same text.
            </span>
          </label>
        </div>

        <button
          type="button"
          className="link-button"
          onClick={() => onChange(DEFAULT_CALCULATOR_ASSUMPTIONS)}
        >
          Reset to defaults
        </button>
      </div>
    </details>
  );
}
