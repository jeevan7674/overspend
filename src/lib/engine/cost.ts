import { CACHE_HIT_RATE } from "./assumptions";
import type { ModelPrice, WorkloadLine } from "./types";

const TOKENS_PER_PRICE_UNIT = 1_000_000;

export type UsageVolume = Pick<
  WorkloadLine,
  "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens"
>;

export type LineVolume = UsageVolume &
  Pick<WorkloadLine, "cachedPrefixShare" | "batchableShare">;

export interface PricingOptions {
  /** Price the repeated prefix at the provider's cache rates. */
  useCaching: boolean;
  /** Apply the provider's batch discount to the share of traffic that can wait. */
  useBatch: boolean;
  /** Override cache hit rate (0–1). Defaults to CACHE_HIT_RATE (0.9). */
  cacheHitRate?: number;
  /** Token count multiplier (e.g. 1.3 for Claude 4.7+ tokenizer overhead). Defaults to 1. */
  tokenMultiplier?: number;
}

function assertNonNegativeFinite(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative finite number, got ${value}`);
  }
}

function assertShare(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0 || value > 1) {
    throw new RangeError(`${name} must be between 0 and 1, got ${value}`);
  }
}

/**
 * Baseline monthly cost in USD at list price: no caching, no batch, no discounts.
 * Every saving lever is measured against this number.
 */
export function monthlyListCost(
  usage: UsageVolume,
  price: ModelPrice,
  tokenMultiplier = 1,
): number {
  assertNonNegativeFinite("requestsPerMonth", usage.requestsPerMonth);
  assertNonNegativeFinite("avgInputTokens", usage.avgInputTokens);
  assertNonNegativeFinite("avgOutputTokens", usage.avgOutputTokens);
  assertNonNegativeFinite("tokenMultiplier", tokenMultiplier);

  const inputTokens = usage.requestsPerMonth * usage.avgInputTokens * tokenMultiplier;
  const outputTokens = usage.requestsPerMonth * usage.avgOutputTokens * tokenMultiplier;

  return (
    (inputTokens * price.inputPerM + outputTokens * price.outputPerM) /
    TOKENS_PER_PRICE_UNIT
  );
}

/**
 * Monthly cost of a volume of traffic on one model, with caching and/or batch
 * pricing switched on where the provider supports them.
 *
 * Caching: the cached-prefix share of input tokens is read from cache at the
 * cached rate `cacheHitRate` of the time; the remaining reads are cache writes,
 * charged at the cache-write price (or normal input price if there is none).
 *
 * Batch: the batchable share of requests gets the provider's batch discount,
 * applied to that share's full cost (input, cached input and output).
 */
export function monthlyCost(
  volume: LineVolume,
  price: ModelPrice,
  options: PricingOptions,
): number {
  assertShare("cachedPrefixShare", volume.cachedPrefixShare);
  assertShare("batchableShare", volume.batchableShare);
  const hitRate = options.cacheHitRate ?? CACHE_HIT_RATE;
  assertShare("cacheHitRate", hitRate);
  const tokenMultiplier = options.tokenMultiplier ?? 1;

  const listCost = monthlyListCost(volume, price, tokenMultiplier);

  let cost = listCost;

  if (options.useCaching && price.cachedInputPerM !== undefined) {
    const prefixTokens =
      volume.requestsPerMonth *
      volume.avgInputTokens *
      tokenMultiplier *
      volume.cachedPrefixShare;
    const writePrice = price.cacheWritePerM ?? price.inputPerM;
    const prefixCostAtList = prefixTokens * price.inputPerM;
    const prefixCostCached =
      prefixTokens * (hitRate * price.cachedInputPerM + (1 - hitRate) * writePrice);
    cost -= (prefixCostAtList - prefixCostCached) / TOKENS_PER_PRICE_UNIT;
  }

  if (options.useBatch && price.batchDiscount !== undefined) {
    cost -= cost * volume.batchableShare * price.batchDiscount;
  }

  return cost;
}
