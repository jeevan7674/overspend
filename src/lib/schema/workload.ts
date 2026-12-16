import { z } from "zod";
import { QUALITY_NEEDS, TASK_TYPES } from "@/lib/engine/types";

/**
 * Runtime schema for a workload line. Used to validate both the manual form
 * and, later, the structured output returned by the plain-English intake LLM.
 */
export const workloadLineSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(120),
  modelId: z.string().min(1),
  requestsPerMonth: z.number().int().nonnegative().max(10_000_000_000),
  avgInputTokens: z.number().nonnegative().max(2_000_000),
  avgOutputTokens: z.number().nonnegative().max(200_000),
  taskType: z.enum(TASK_TYPES),
  quality: z.enum(QUALITY_NEEDS),
  cachedPrefixShare: z.number().min(0).max(1),
  batchableShare: z.number().min(0).max(1),
});

export const workloadSchema = z.object({
  lines: z.array(workloadLineSchema).min(1).max(20),
});

export type WorkloadInput = z.infer<typeof workloadSchema>;
