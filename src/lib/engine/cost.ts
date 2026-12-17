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
export function monthlyListCost(usage: UsageVolume, price: ModelPrice): number {
  assertNonNegativeFinite("requestsPerMonth", usage.requestsPerMonth);
  assertNonNegativeFinite("avgInputTokens", usage.avgInputTokens);
  assertNonNegativeFinite("avgOutputTokens", usage.avgOutputTokens);

  const inputTokens = usage.requestsPerMonth * usage.avgInputTokens;
  const outputTokens = usage.requestsPerMonth * usage.avgOutputTokens;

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
 * cached rate CACHE_HIT_RATE of the time; the remaining reads are cache writes,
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
  const listCost = monthlyListCost(volume, price);

  let cost = listCost;

  if (options.useCaching && price.cachedInputPerM !== undefined) {
    const prefixTokens =
      volume.requestsPerMonth * volume.avgInputTokens * volume.cachedPrefixShare;
    const writePrice = price.cacheWritePerM ?? price.inputPerM;
    const prefixCostAtList = prefixTokens * price.inputPerM;
    const prefixCostCached =
      prefixTokens *
      (CACHE_HIT_RATE * price.cachedInputPerM + (1 - CACHE_HIT_RATE) * writePrice);
    cost -= (prefixCostAtList - prefixCostCached) / TOKENS_PER_PRICE_UNIT;
  }

  if (options.useBatch && price.batchDiscount !== undefined) {
    cost -= cost * volume.batchableShare * price.batchDiscount;
  }

  return cost;
}
