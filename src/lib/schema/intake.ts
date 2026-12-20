import { z } from "zod";
import { MODELS } from "@/lib/data/models";
import { QUALITY_NEEDS, TASK_TYPES, type QualityNeed, type TaskType } from "@/lib/engine/types";
import { workloadLineSchema } from "@/lib/schema/workload";

export const MAX_INTAKE_CHARS = 2000;

export const INFERRED_FIELD_NAMES = [
  "label",
  "modelId",
  "requestsPerMonth",
  "avgInputTokens",
  "avgOutputTokens",
  "taskType",
  "quality",
  "cachedPrefixShare",
  "batchableShare",
] as const;
export type InferredField = (typeof INFERRED_FIELD_NAMES)[number];

export const intakeRequestSchema = z.object({
  description: z
    .string()
    .trim()
    .min(10, "Describe your workload in at least a short sentence.")
    .max(MAX_INTAKE_CHARS, `Please keep your description under ${MAX_INTAKE_CHARS} characters.`),
});

const rawIntakeLineSchema = z.object({
  label: z.string().trim().min(1).max(120),
  modelId: z.string().trim().min(1),
  requestsPerMonth: z.number().finite().nonnegative().max(10_000_000_000),
  avgInputTokens: z.number().finite().nonnegative().max(2_000_000),
  avgOutputTokens: z.number().finite().nonnegative().max(200_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_NEEDS),
  cachedPrefixShare: z.number().finite().min(0).max(1),
  batchableShare: z.number().finite().min(0).max(1),
  inferredFields: z.array(z.enum(INFERRED_FIELD_NAMES)).default([]),
});

const rawIntakeResponseSchema = z.object({
  lines: z.array(rawIntakeLineSchema).min(1).max(20),
  notes: z.array(z.string().max(240)).max(5).optional().default([]),
});

export interface ParsedIntakeLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityNeed;
  cachedPrefixShare: number;
  batchableShare: number;
  inferredFields: InferredField[];
}

export type IntakeParseResult =
  | { ok: true; lines: ParsedIntakeLine[]; notes: string[]; warnings: string[] }
  | { ok: false; error: string };

const MODEL_IDS = new Set(MODELS.map((m) => m.id));

/**
 * Strip markdown code fences if a model wraps JSON in ```json ... ```.
 */
function extractJsonObject(text: string): unknown {
  const trimmed = text.trim();
  const fenced = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  const candidate = fenced ? fenced[1].trim() : trimmed;
  return JSON.parse(candidate);
}

/**
 * Validate raw LLM text (or an already-parsed object) against our strict
 * workload schema. Rejects malformed JSON, missing lines, and out-of-range
 * numbers. Unknown model IDs are never silently dropped into invalid engine
 * state — they are replaced with `gpt-4o` (a sensible default) and flagged
 * in `inferredFields` + `warnings` so the user reviews and corrects them.
 */
export function parseIntakeOutput(raw: string | unknown): IntakeParseResult {
  let payload: unknown = raw;
  if (typeof raw === "string") {
    try {
      payload = extractJsonObject(raw);
    } catch {
      return {
        ok: false,
        error: "The intake response wasn't valid JSON. Please try again or use the form below.",
      };
    }
  }

  const parsed = rawIntakeResponseSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: "We couldn't turn that description into valid workload lines. Please fill in the form below.",
    };
  }

  const warnings: string[] = [];
  const lines: ParsedIntakeLine[] = [];

  for (let i = 0; i < parsed.data.lines.length; i++) {
    const rawLine = parsed.data.lines[i];
    const inferred = new Set<InferredField>(rawLine.inferredFields);
    let modelId = rawLine.modelId;

    if (!MODEL_IDS.has(modelId)) {
      warnings.push(
        `Workload "${rawLine.label}": unknown model "${modelId}" was defaulted to GPT-4o — please confirm which model you use.`,
      );
      modelId = "gpt-4o";
      inferred.add("modelId");
    }

    const requestsPerMonth = Math.round(rawLine.requestsPerMonth);
    const avgInputTokens = Math.round(rawLine.avgInputTokens);
    const avgOutputTokens = Math.round(rawLine.avgOutputTokens);
    if (requestsPerMonth !== rawLine.requestsPerMonth) inferred.add("requestsPerMonth");

    const id = `intake-${Date.now().toString(36)}-${i}`;
    const validated = workloadLineSchema.safeParse({
      id,
      label: rawLine.label,
      modelId,
      requestsPerMonth,
      avgInputTokens,
      avgOutputTokens,
      taskType: rawLine.taskType,
      quality: rawLine.quality,
      cachedPrefixShare: rawLine.cachedPrefixShare,
      batchableShare: rawLine.batchableShare,
    });

    if (!validated.success) {
      return {
        ok: false,
        error: `Workload "${rawLine.label}" had invalid values. Please enter it in the form below.`,
      };
    }

    lines.push({
      ...validated.data,
      inferredFields: Array.from(inferred),
    });
  }

  return { ok: true, lines, notes: parsed.data.notes, warnings };
}
