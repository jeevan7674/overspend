import type { QualityNeed, TaskType, Tier } from "./types";

/**
 * Every assumption the engine makes, in one place, so the results page and
 * ARCHITECTURE.md can show them. Change a number here, not inside a formula.
 */

/** Lowest tier number (= highest quality) a user's quality need still accepts. */
export const MAX_TIER_FOR_QUALITY: Record<QualityNeed, Tier> = {
  must_stay_frontier: 1,
  good_enough: 2,
  cheapest_that_works: 3,
};

/**
 * Share of cached-prefix reads that hit the cache. The rest are cache writes,
 * charged at the provider's cache-write price (or normal input price if none).
 * 0.9 assumes steady traffic that keeps the cache warm.
 */
export const CACHE_HIT_RATE = 0.9;

/**
 * Share of requests that are "easy" enough to route to a budget model while
 * the rest stay on the current (or recommended) model. Conservative guesses
 * per task type; the results page shows them so users can judge.
 */
export const ROUTABLE_SHARE: Record<TaskType, number> = {
  chat: 0.3,
  classification_extraction: 0.4,
  summarisation: 0.3,
  code_generation: 0.2,
  rag_qa: 0.3,
  agentic: 0.1,
};

/** Meterline's committed-capacity discount off list price (given in the brief). */
export const COMMITTED_CAPACITY_DISCOUNT = 0.2;
