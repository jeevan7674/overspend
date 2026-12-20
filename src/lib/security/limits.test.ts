import { beforeEach, describe, expect, it } from "vitest";
import {
  __resetMemoryLimitsForTest,
  checkRateLimit,
  reconcileLlmBudget,
  reserveLlmBudget,
} from "./limits";

describe("rate limiting and daily LLM budget cap", () => {
  beforeEach(() => {
    __resetMemoryLimitsForTest();
  });

  it("enforces per-IP request limits within the window", async () => {
    const first = await checkRateLimit("intake:ip-a", 2, 60);
    const second = await checkRateLimit("intake:ip-a", 2, 60);
    const third = await checkRateLimit("intake:ip-a", 2, 60);
    const otherIp = await checkRateLimit("intake:ip-b", 2, 60);

    expect(first.allowed).toBe(true);
    expect(second.allowed).toBe(true);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
    expect(otherIp.allowed).toBe(true);
  });

  it("never allows total daily LLM reservations past the configured budget cap", async () => {
    const r1 = await reserveLlmBudget(0.005, 0.01);
    const r2 = await reserveLlmBudget(0.005, 0.01);
    const r3 = await reserveLlmBudget(0.005, 0.01);

    expect(r1.allowed).toBe(true);
    expect(r2.allowed).toBe(true);
    expect(r3.allowed).toBe(false);
    expect(r3.spentUsd).toBeCloseTo(0.01, 6);
  });

  it("reconciles reserved budget down to actual spend (including $0 on provider failure)", async () => {
    const r1 = await reserveLlmBudget(0.005, 0.01);
    expect(r1.allowed).toBe(true);
    await reconcileLlmBudget(r1.key, r1.reservedUsd, 0.001);

    const r2 = await reserveLlmBudget(0.005, 0.01);
    expect(r2.allowed).toBe(true);
    await reconcileLlmBudget(r2.key, r2.reservedUsd, 0);

    // Remaining budget should now be 0.01 - 0.001 = 0.009, so another 0.005 fits.
    const r3 = await reserveLlmBudget(0.005, 0.01);
    expect(r3.allowed).toBe(true);
  });
});
