import { workloadLineSchema } from "@/lib/schema/workload";
import type { QualityNeed, TaskType, WorkloadLine } from "@/lib/engine/types";

/**
 * What the form holds: numbers as the strings the user typed, shares as
 * percentages. Converted to a WorkloadLine (and validated) before the engine
 * sees it, so a half-typed number never reaches the maths.
 */
export interface FormLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: string;
  avgInputTokens: string;
  avgOutputTokens: string;
  taskType: TaskType;
  quality: QualityNeed;
  cachedPrefixPct: string;
  batchablePct: string;
}

export type FieldErrors = Partial<Record<keyof FormLine, string>>;

export interface ParseResult {
  /** Lines that passed validation, ready for the engine. */
  lines: WorkloadLine[];
  /** Errors per form line, by index; an empty object means that line is valid. */
  errors: FieldErrors[];
  /** True when every line is valid. */
  ok: boolean;
}

let counter = 0;
export const newLineId = () => `line-${Date.now().toString(36)}-${(counter++).toString(36)}`;

export function blankLine(id = newLineId()): FormLine {
  return {
    id,
    label: "",
    modelId: "gpt-4o",
    requestsPerMonth: "",
    avgInputTokens: "",
    avgOutputTokens: "",
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixPct: "0",
    batchablePct: "0",
  };
}

const FIELD_FOR: Record<string, keyof FormLine> = {
  cachedPrefixShare: "cachedPrefixPct",
  batchableShare: "batchablePct",
};

const MESSAGES: Partial<Record<keyof FormLine, string>> = {
  requestsPerMonth: "Enter a whole number of requests, 0 or more.",
  avgInputTokens: "Enter the average input tokens per request.",
  avgOutputTokens: "Enter the average output tokens per request.",
  cachedPrefixPct: "Enter a percentage from 0 to 100.",
  batchablePct: "Enter a percentage from 0 to 100.",
  label: "Give this workload a short name.",
};

/** "40,000" → 40000; "" or "abc" → NaN (which the schema rejects). */
function toNumber(raw: string): number {
  const cleaned = raw.replace(/[,\s_]/g, "");
  return cleaned === "" ? Number.NaN : Number(cleaned);
}

export function toWorkloadLine(f: FormLine, index: number): WorkloadLine {
  return {
    id: f.id,
    label: f.label.trim() || `Workload ${index + 1}`,
    modelId: f.modelId,
    requestsPerMonth: toNumber(f.requestsPerMonth),
    avgInputTokens: toNumber(f.avgInputTokens),
    avgOutputTokens: toNumber(f.avgOutputTokens),
    taskType: f.taskType,
    quality: f.quality,
    cachedPrefixShare: toNumber(f.cachedPrefixPct) / 100,
    batchableShare: toNumber(f.batchablePct) / 100,
  };
}

export function parseForm(form: FormLine[]): ParseResult {
  const errors: FieldErrors[] = form.map(() => ({}));
  const lines: WorkloadLine[] = [];
  form.forEach((f, i) => {
    const result = workloadLineSchema.safeParse(toWorkloadLine(f, i));
    if (result.success) {
      lines.push(result.data);
      return;
    }
    for (const issue of result.error.issues) {
      const key = String(issue.path[0]);
      const field = (FIELD_FOR[key] ?? key) as keyof FormLine;
      errors[i][field] ??= MESSAGES[field] ?? issue.message;
    }
  });
  return { lines, errors, ok: errors.every((e) => Object.keys(e).length === 0) };
}
