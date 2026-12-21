"use client";

import { useEffect, useMemo, useState } from "react";
import { MODELS, PRICES_CHECKED_ON } from "@/lib/data/models";
import { WORKLOAD_PRESETS } from "@/lib/data/presets";
import {
  PROJECTED_2027_DATE,
  withProjected2027Pricing,
} from "@/lib/data/pricing-alerts";
import { TIERS } from "@/lib/data/tiers";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft-storage";
import { analyseWorkload } from "@/lib/engine/levers";
import type { QualityNeed, TaskType } from "@/lib/engine/types";
import { moneyRounded } from "@/lib/format";
import type { InferredField } from "@/lib/schema/intake";
import { blankLine, type FormLine, parseForm } from "@/lib/workload-form";
import {
  AssumptionsBar,
  DEFAULT_CALCULATOR_ASSUMPTIONS,
  type CalculatorAssumptions,
} from "./AssumptionsBar";
import { LeadCapture } from "./LeadCapture";
import { PlainEnglishIntake } from "./PlainEnglishIntake";
import { Results } from "./Results";

const BASE_CATALOG = { models: MODELS, tiers: TIERS };
const CATALOG_2027 = withProjected2027Pricing(BASE_CATALOG);

const PROVIDER_LABEL: Record<string, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  open_weight_hosted: "Open-weight (Groq)",
};

const TASKS: { value: TaskType; label: string }[] = [
  { value: "chat", label: "Chat or assistant" },
  { value: "classification_extraction", label: "Classification or extraction" },
  { value: "summarisation", label: "Summarisation" },
  { value: "code_generation", label: "Code generation" },
  { value: "rag_qa", label: "Q&A over documents (RAG)" },
  { value: "agentic", label: "Agent or multi-step" },
];

const QUALITY: { value: QualityNeed; label: string }[] = [
  { value: "must_stay_frontier", label: "Must stay frontier" },
  { value: "good_enough", label: "Good enough is fine" },
  { value: "cheapest_that_works", label: "Cheapest that works" },
];

const FORM_TO_INFERRED: Partial<Record<keyof FormLine, InferredField>> = {
  label: "label",
  modelId: "modelId",
  requestsPerMonth: "requestsPerMonth",
  avgInputTokens: "avgInputTokens",
  avgOutputTokens: "avgOutputTokens",
  taskType: "taskType",
  quality: "quality",
  cachedPrefixPct: "cachedPrefixShare",
  batchablePct: "batchableShare",
};

const modelGroups = Object.entries(
  MODELS.reduce<Record<string, typeof MODELS>>((acc, m) => {
    (acc[m.provider] ??= []).push(m);
    return acc;
  }, {}),
);

export function Calculator() {
  const [lines, setLines] = useState<FormLine[]>(() => [blankLine("line-1")]);
  const [inferredById, setInferredById] = useState<Record<string, InferredField[]>>({});
  const [assumptions, setAssumptions] = useState<CalculatorAssumptions>(
    DEFAULT_CALCULATOR_ASSUMPTIONS,
  );
  const [restored, setRestored] = useState(false);

  // Restore the saved draft after hydration, so server and client HTML match.
  useEffect(() => {
    const draft = loadDraft();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- one-time sync from localStorage
    if (draft) setLines(draft);
    setRestored(true);
  }, []);

  useEffect(() => {
    if (restored) saveDraft(lines);
  }, [lines, restored]);

  const activeCatalog = assumptions.useProjected2027 ? CATALOG_2027 : BASE_CATALOG;
  const engineOptions = useMemo(
    () => ({
      enabledLevers: assumptions.enabledLevers,
      cacheHitRate: assumptions.cacheHitRatePct / 100,
      adjustClaudeTokenizer: assumptions.adjustClaudeTokenizer,
    }),
    [assumptions],
  );

  const parsed = useMemo(() => parseForm(lines), [lines]);
  const analysis = useMemo(
    () =>
      parsed.lines.length > 0
        ? analyseWorkload(parsed.lines, activeCatalog, engineOptions)
        : null,
    [parsed, activeCatalog, engineOptions],
  );
  const incomplete = lines.length - parsed.lines.length;

  const lineCostById = useMemo(() => {
    const map = new Map<string, number>();
    if (analysis) {
      for (const l of analysis.lines) map.set(l.lineId, l.currentCost);
    }
    return map;
  }, [analysis]);

  const update = (id: string, patch: Partial<FormLine>) => {
    setLines((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    const edited = (Object.keys(patch) as (keyof FormLine)[])
      .map((k) => FORM_TO_INFERRED[k])
      .filter((k): k is InferredField => Boolean(k));
    if (edited.length > 0) {
      setInferredById((prev) => {
        const cur = prev[id];
        if (!cur) return prev;
        return { ...prev, [id]: cur.filter((f) => !edited.includes(f)) };
      });
    }
  };

  const applyIntake = (nextLines: FormLine[], nextInferred: Record<string, InferredField[]>) => {
    setLines(nextLines);
    setInferredById(nextInferred);
  };

  const loadPreset = (presetLines: FormLine[]) => {
    setLines(presetLines.map((l, idx) => ({ ...l, id: `${l.id}-${Date.now().toString(36)}-${idx}` })));
    setInferredById({});
  };

  const isGuessed = (lineId: string, field: keyof FormLine) => {
    const mapped = FORM_TO_INFERRED[field];
    return Boolean(mapped && inferredById[lineId]?.includes(mapped));
  };

  const guessedBadge = (lineId: string, field: keyof FormLine) =>
    isGuessed(lineId, field) ? <span className="inferred-badge">Guessed</span> : null;

  const errors = parsed.errors;
  // Only show errors on fields the user has typed into, not on an empty new line.
  const touched = (l: FormLine) =>
    l.requestsPerMonth !== "" || l.avgInputTokens !== "" || l.avgOutputTokens !== "";

  return (
    <div className="calc-shell">
      <PlainEnglishIntake onApply={applyIntake} />

      <div className="preset-bar no-print" aria-label="Sample workloads">
        <span className="preset-label">Or load a sample bill:</span>
        {WORKLOAD_PRESETS.map((preset) => (
          <button
            key={preset.id}
            type="button"
            className="preset-pill"
            title={preset.summary}
            onClick={() => loadPreset(preset.lines)}
          >
            {preset.label}
          </button>
        ))}
      </div>

      <AssumptionsBar value={assumptions} onChange={setAssumptions} />

      <div className="calc">
        <form className="calc-form" onSubmit={(e) => e.preventDefault()} noValidate>
          {lines.map((line, i) => {
            const err = touched(line) ? (errors[i] ?? {}) : {};
            const fid = (name: string) => `${line.id}-${name}`;
            const currentCost = lineCostById.get(line.id);

            const numberField = (
              name:
                | "requestsPerMonth"
                | "avgInputTokens"
                | "avgOutputTokens"
                | "cachedPrefixPct"
                | "batchablePct",
              label: string,
              hint?: string,
              suffix?: string,
            ) => (
              <div className="field">
                <label htmlFor={fid(name)}>
                  {label} {guessedBadge(line.id, name)}
                </label>
                {hint && (
                  <p className="hint" id={fid(`${name}-hint`)}>
                    {hint}
                  </p>
                )}
                <div className="input-wrap">
                  <input
                    id={fid(name)}
                    inputMode="numeric"
                    autoComplete="off"
                    value={line[name]}
                    onChange={(e) => update(line.id, { [name]: e.target.value })}
                    aria-invalid={err[name] ? true : undefined}
                    aria-describedby={
                      [hint && fid(`${name}-hint`), err[name] && fid(`${name}-err`)]
                        .filter(Boolean)
                        .join(" ") || undefined
                    }
                  />
                  {suffix && <span className="suffix">{suffix}</span>}
                </div>
                {err[name] && (
                  <p className="field-error" id={fid(`${name}-err`)}>
                    {err[name]}
                  </p>
                )}
              </div>
            );

            return (
              <fieldset key={line.id} className="calc-line">
                <legend>
                  <span className="legend-row">
                    <span>{line.label.trim() || `Workload ${i + 1}`}</span>
                    {currentCost !== undefined && currentCost > 0 && (
                      <span className="legend-cost">{moneyRounded(currentCost)}/mo</span>
                    )}
                  </span>
                </legend>

                <div className="field field-wide">
                  <label htmlFor={fid("label")}>
                    What is it? {guessedBadge(line.id, "label")}
                  </label>
                  <input
                    id={fid("label")}
                    placeholder="e.g. Support chatbot"
                    value={line.label}
                    maxLength={120}
                    onChange={(e) => update(line.id, { label: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor={fid("model")}>
                    Model you use now {guessedBadge(line.id, "modelId")}
                  </label>
                  <select
                    id={fid("model")}
                    value={line.modelId}
                    onChange={(e) => update(line.id, { modelId: e.target.value })}
                  >
                    {modelGroups.map(([provider, models]) => (
                      <optgroup key={provider} label={PROVIDER_LABEL[provider] ?? provider}>
                        {models.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.displayName}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor={fid("task")}>
                    Task {guessedBadge(line.id, "taskType")}
                  </label>
                  <select
                    id={fid("task")}
                    value={line.taskType}
                    onChange={(e) => update(line.id, { taskType: e.target.value as TaskType })}
                  >
                    {TASKS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor={fid("quality")}>
                    Quality you need {guessedBadge(line.id, "quality")}
                  </label>
                  <select
                    id={fid("quality")}
                    value={line.quality}
                    onChange={(e) => update(line.id, { quality: e.target.value as QualityNeed })}
                  >
                    {QUALITY.map((q) => (
                      <option key={q.value} value={q.value}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>

                {numberField("requestsPerMonth", "Requests per month")}
                {numberField(
                  "avgInputTokens",
                  "Input tokens per request",
                  "Average, including the system prompt.",
                )}
                {numberField(
                  "avgOutputTokens",
                  "Output tokens per request",
                  "Average length of the reply.",
                )}
                {numberField(
                  "cachedPrefixPct",
                  "Repeated part of each prompt",
                  "System prompt or shared context that's the same every time.",
                  "%",
                )}
                {numberField(
                  "batchablePct",
                  "Requests that can wait 24 hours",
                  "Overnight jobs, backfills, anything nobody is waiting on.",
                  "%",
                )}

                {lines.length > 1 && (
                  <button
                    type="button"
                    className="link-button"
                    onClick={() => setLines((ls) => ls.filter((l) => l.id !== line.id))}
                  >
                    Remove {line.label.trim() || `workload ${i + 1}`}
                  </button>
                )}
              </fieldset>
            );
          })}

          <div className="calc-actions no-print">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => setLines((ls) => [...ls, blankLine()])}
              disabled={lines.length >= 20}
            >
              Add another workload
            </button>
            <button
              type="button"
              className="link-button"
              onClick={() => {
                clearDraft();
                setInferredById({});
                setLines([blankLine()]);
              }}
            >
              Start over
            </button>
          </div>
        </form>

        <section className="calc-results" aria-live="polite" aria-labelledby="results-title">
          <h2 id="results-title" className="sr-only">
            Your results
          </h2>
          {incomplete > 0 && analysis && (
            <p className="results-incomplete">
              {incomplete === 1 ? "One workload isn't" : `${incomplete} workloads aren't`} filled in
              yet, so {incomplete === 1 ? "it's" : "they're"} not included below.
            </p>
          )}
          {analysis ? (
            <>
              <Results
                analysis={analysis}
                lines={parsed.lines}
                pricesCheckedOn={
                  assumptions.useProjected2027 ? `${PROJECTED_2027_DATE} (projected)` : PRICES_CHECKED_ON
                }
                options={engineOptions}
                usingProjected2027={assumptions.useProjected2027}
              />
              <div className="no-print">
                <LeadCapture analysis={analysis} lines={parsed.lines} />
              </div>
            </>
          ) : (
            <p className="results-empty">
              Describe your workload above, pick a sample bill, or fill in requests and tokens to
              see what it should cost.
            </p>
          )}
        </section>
      </div>
    </div>
  );
}
