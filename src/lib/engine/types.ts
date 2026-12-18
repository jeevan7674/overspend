/**
 * Core domain types for the Overspend cost engine.
 *
 * The engine is deterministic, pure TypeScript. No LLM is involved in any
 * calculation: the LLM only helps fill in a WorkloadLine from plain English.
 */

export const TASK_TYPES = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
] as const;
export type TaskType = (typeof TASK_TYPES)[number];

export const QUALITY_NEEDS = [
  "must_stay_frontier",
  "good_enough",
  "cheapest_that_works",
] as const;
export type QualityNeed = (typeof QUALITY_NEEDS)[number];

export const PROVIDERS = [
  "openai",
  "anthropic",
  "google",
  "mistral",
  "deepseek",
  "open_weight_hosted",
] as const;
export type Provider = (typeof PROVIDERS)[number];

/** Prices are USD per 1M tokens, taken from the provider's official pricing page. */
export interface ModelPrice {
  id: string;
  provider: Provider;
  displayName: string;
  inputPerM: number;
  outputPerM: number;
  /** Price for input tokens read from the prompt cache, if the provider offers caching. */
  cachedInputPerM?: number;
  /** Extra price for writing tokens to the cache, if the provider charges for it. */
  cacheWritePerM?: number;
  /** Fractional discount for batch / async APIs, e.g. 0.5 for 50% off. */
  batchDiscount?: number;
}

/**
 * Quality tier of a model for one task type.
 * 1 = frontier, 2 = strong mid-tier, 3 = budget but adequate.
 * Placements and their sources live in MODEL_TIERS.md.
 */
export type Tier = 1 | 2 | 3;

/** Missing task = not rated for that task, so never recommended for it. */
export type TierTable = Record<string, Partial<Record<TaskType, Tier>>>;

export interface ModelCatalog {
  models: ModelPrice[];
  tiers: TierTable;
}

/** One line of a user's workload, e.g. "support chat on Model A". */
export interface WorkloadLine {
  id: string;
  label: string;
  modelId: string;
  requestsPerMonth: number;
  avgInputTokens: number;
  avgOutputTokens: number;
  taskType: TaskType;
  quality: QualityNeed;
  /** 0–1: share of input tokens that are a repeated prefix (system prompt, shared context). */
  cachedPrefixShare: number;
  /** 0–1: share of requests that can wait up to 24 hours. */
  batchableShare: number;
}
