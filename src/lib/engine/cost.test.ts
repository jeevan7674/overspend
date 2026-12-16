import { describe, expect, it } from "vitest";
import { monthlyListCost } from "./cost";
import type { ModelPrice } from "./types";

// Round test numbers, not real prices: these tests check the arithmetic only.
const testModel: ModelPrice = {
  id: "test-model",
  provider: "openai",
  displayName: "Test Model",
  inputPerM: 2,
  outputPerM: 8,
};

describe("monthlyListCost", () => {
  it("prices input and output tokens per 1M at list price", () => {
    // 10,000 requests × 1,000 input = 10M input tokens × $2 = $20
    // 10,000 requests × 500 output  =  5M output tokens × $8 = $40
    const cost = monthlyListCost(
      { requestsPerMonth: 10_000, avgInputTokens: 1_000, avgOutputTokens: 500 },
      testModel,
    );
    expect(cost).toBeCloseTo(60, 10);
  });

  it("returns zero for a workload with no requests", () => {
    expect(
      monthlyListCost(
        { requestsPerMonth: 0, avgInputTokens: 1_000, avgOutputTokens: 500 },
        testModel,
      ),
    ).toBe(0);
  });

  it("rejects negative or non-finite inputs instead of returning a wrong number", () => {
    expect(() =>
      monthlyListCost(
        { requestsPerMonth: -1, avgInputTokens: 1_000, avgOutputTokens: 500 },
        testModel,
      ),
    ).toThrow(RangeError);
    expect(() =>
      monthlyListCost(
        { requestsPerMonth: 10, avgInputTokens: Number.NaN, avgOutputTokens: 500 },
        testModel,
      ),
    ).toThrow(RangeError);
  });
});
