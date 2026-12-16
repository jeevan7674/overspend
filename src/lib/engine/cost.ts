import type { ModelPrice, WorkloadLine } from "./types";

const TOKENS_PER_PRICE_UNIT = 1_000_000;

export type UsageVolume = Pick<
  WorkloadLine,
  "requestsPerMonth" | "avgInputTokens" | "avgOutputTokens"
>;

function assertNonNegativeFinite(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`${name} must be a non-negative finite number, got ${value}`);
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
