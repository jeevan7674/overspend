"use client";

import { useState } from "react";
import { MODELS } from "@/lib/data/models";
import type { QualityNeed, TaskType } from "@/lib/engine/types";
import {
  MAX_INTAKE_CHARS,
  type InferredField,
  type ParsedIntakeLine,
} from "@/lib/schema/intake";
import type { FormLine } from "@/lib/workload-form";

const EXAMPLE_PROMPT =
  "We run a customer support chatbot on GPT-4o handling about 80,000 chats a month with long system prompts. We also classify 300,000 support tickets a month overnight using Claude Sonnet 4.5.";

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

interface DraftProposal {
  lines: ParsedIntakeLine[];
  notes: string[];
  warnings: string[];
}

function toFormLine(p: ParsedIntakeLine): FormLine {
  return {
    id: p.id,
    label: p.label,
    modelId: p.modelId,
    requestsPerMonth: String(Math.round(p.requestsPerMonth)),
    avgInputTokens: String(Math.round(p.avgInputTokens)),
    avgOutputTokens: String(Math.round(p.avgOutputTokens)),
    taskType: p.taskType,
    quality: p.quality,
    cachedPrefixPct: String(Math.round(p.cachedPrefixShare * 100)),
    batchablePct: String(Math.round(p.batchableShare * 100)),
  };
}

export function PlainEnglishIntake({
  onApply,
}: {
  onApply: (lines: FormLine[], inferredById: Record<string, InferredField[]>) => void;
}) {
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [proposal, setProposal] = useState<DraftProposal | null>(null);

  const isInferred = (line: ParsedIntakeLine, field: InferredField) =>
    line.inferredFields.includes(field);

  const updateProposal = (id: string, patch: Partial<ParsedIntakeLine>) => {
    setProposal((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        lines: prev.lines.map((l) => {
          if (l.id !== id) return l;
          const editedKeys = Object.keys(patch) as InferredField[];
          return {
            ...l,
            ...patch,
            inferredFields: l.inferredFields.filter((f) => !editedKeys.includes(f)),
          };
        }),
      };
    });
  };

  const handleExtract = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = text.trim();
    if (trimmed.length < 10) {
      setError("Describe your workload in at least a short sentence, or use the form below.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ description: trimmed }),
      });
      const data = (await res.json()) as
        | { ok: true; lines: ParsedIntakeLine[]; notes: string[]; warnings: string[] }
        | { ok: false; error: string };

      if (!res.ok || !data.ok) {
        setProposal(null);
        setError(
          "error" in data && data.error
            ? data.error
            : "We couldn't parse that right now. Please fill in the manual form below.",
        );
        return;
      }

      setProposal({ lines: data.lines, notes: data.notes ?? [], warnings: data.warnings ?? [] });
    } catch {
      setProposal(null);
      setError("Couldn't reach the extraction service. Please use the manual form below.");
    } finally {
      setLoading(false);
    }
  };

  const handleApply = () => {
    if (!proposal) return;
    const inferredById: Record<string, InferredField[]> = {};
    for (const l of proposal.lines) inferredById[l.id] = l.inferredFields;
    onApply(proposal.lines.map(toFormLine), inferredById);
    setProposal(null);
  };

  const badge = (show: boolean) =>
    show ? <span className="inferred-badge">Guessed</span> : null;

  return (
    <section className="intake-card" aria-labelledby="intake-heading">
      <div className="intake-head">
        <h2 id="intake-heading">Describe your workload in plain English</h2>
        <p className="hint">
          Optional shortcut. An AI turns your note into draft fields for you to review — nothing is
          calculated until you approve, and your text isn&apos;t stored.
        </p>
      </div>

      <form onSubmit={handleExtract} className="intake-form">
        <label htmlFor="intake-text" className="sr-only">
          Describe your LLM workloads
        </label>
        <textarea
          id="intake-text"
          rows={3}
          maxLength={MAX_INTAKE_CHARS}
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={EXAMPLE_PROMPT}
          disabled={loading}
        />
        <div className="intake-actions">
          <button type="submit" className="button button-compact" disabled={loading}>
            {loading ? "Extracting…" : "Fill the form for me"}
          </button>
          <button
            type="button"
            className="link-button"
            onClick={() => setText(EXAMPLE_PROMPT)}
            disabled={loading}
          >
            Try an example
          </button>
          <span className="char-count" aria-live="polite">
            {text.length}/{MAX_INTAKE_CHARS}
          </span>
        </div>
      </form>

      {error && (
        <p className="intake-error" role="alert">
          {error}
        </p>
      )}

      {proposal && (
        <div className="intake-review" aria-live="polite">
          <h3>Review before we calculate</h3>
          <p className="hint">
            Fields marked <span className="inferred-badge">Guessed</span> weren&apos;t stated in
            your note. Edit anything that looks off, then load them into the calculator.
          </p>

          {proposal.warnings.map((w, idx) => (
            <p key={idx} className="intake-warning">
              {w}
            </p>
          ))}
          {proposal.notes.length > 0 && (
            <ul className="intake-notes">
              {proposal.notes.map((n, idx) => (
                <li key={idx}>{n}</li>
              ))}
            </ul>
          )}

          <div className="review-list">
            {proposal.lines.map((line) => (
              <div key={line.id} className="review-card">
                <div className="field field-wide">
                  <label htmlFor={`rev-${line.id}-label`}>
                    Workload {badge(isInferred(line, "label"))}
                  </label>
                  <input
                    id={`rev-${line.id}-label`}
                    value={line.label}
                    onChange={(e) => updateProposal(line.id, { label: e.target.value })}
                  />
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-model`}>
                    Model {badge(isInferred(line, "modelId"))}
                  </label>
                  <select
                    id={`rev-${line.id}-model`}
                    value={line.modelId}
                    onChange={(e) => updateProposal(line.id, { modelId: e.target.value })}
                  >
                    {MODELS.map((m) => (
                      <option key={m.id} value={m.id}>
                        {m.displayName}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-task`}>
                    Task {badge(isInferred(line, "taskType"))}
                  </label>
                  <select
                    id={`rev-${line.id}-task`}
                    value={line.taskType}
                    onChange={(e) =>
                      updateProposal(line.id, { taskType: e.target.value as TaskType })
                    }
                  >
                    {TASKS.map((t) => (
                      <option key={t.value} value={t.value}>
                        {t.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-req`}>
                    Requests / month {badge(isInferred(line, "requestsPerMonth"))}
                  </label>
                  <input
                    id={`rev-${line.id}-req`}
                    type="number"
                    min={0}
                    value={line.requestsPerMonth}
                    onChange={(e) =>
                      updateProposal(line.id, {
                        requestsPerMonth: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-quality`}>
                    Quality {badge(isInferred(line, "quality"))}
                  </label>
                  <select
                    id={`rev-${line.id}-quality`}
                    value={line.quality}
                    onChange={(e) =>
                      updateProposal(line.id, { quality: e.target.value as QualityNeed })
                    }
                  >
                    {QUALITY.map((q) => (
                      <option key={q.value} value={q.value}>
                        {q.label}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-in`}>
                    Avg input tokens {badge(isInferred(line, "avgInputTokens"))}
                  </label>
                  <input
                    id={`rev-${line.id}-in`}
                    type="number"
                    min={0}
                    value={line.avgInputTokens}
                    onChange={(e) =>
                      updateProposal(line.id, {
                        avgInputTokens: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-out`}>
                    Avg output tokens {badge(isInferred(line, "avgOutputTokens"))}
                  </label>
                  <input
                    id={`rev-${line.id}-out`}
                    type="number"
                    min={0}
                    value={line.avgOutputTokens}
                    onChange={(e) =>
                      updateProposal(line.id, {
                        avgOutputTokens: Math.max(0, Math.round(Number(e.target.value) || 0)),
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-cache`}>
                    Repeated prompt % {badge(isInferred(line, "cachedPrefixShare"))}
                  </label>
                  <input
                    id={`rev-${line.id}-cache`}
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(line.cachedPrefixShare * 100)}
                    onChange={(e) =>
                      updateProposal(line.id, {
                        cachedPrefixShare: Math.min(1, Math.max(0, (Number(e.target.value) || 0) / 100)),
                      })
                    }
                  />
                </div>

                <div className="field">
                  <label htmlFor={`rev-${line.id}-batch`}>
                    Wait 24h (batch) % {badge(isInferred(line, "batchableShare"))}
                  </label>
                  <input
                    id={`rev-${line.id}-batch`}
                    type="number"
                    min={0}
                    max={100}
                    value={Math.round(line.batchableShare * 100)}
                    onChange={(e) =>
                      updateProposal(line.id, {
                        batchableShare: Math.min(1, Math.max(0, (Number(e.target.value) || 0) / 100)),
                      })
                    }
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="intake-actions">
            <button type="button" className="button button-compact" onClick={handleApply}>
              Use these workloads
            </button>
            <button type="button" className="link-button" onClick={() => setProposal(null)}>
              Discard draft
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
