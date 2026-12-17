import { describe, expect, it } from "vitest";
import { monthlyCost } from "./cost";
import { analyseLine, analyseWorkload, LEVER_ORDER } from "./levers";
import type { ModelCatalog, TaskType, Tier, WorkloadLine } from "./types";

// Round fixture prices, not real ones: these tests check the engine's logic.
const allTasks = (tier: Tier): Record<TaskType, Tier> => ({
  chat: tier,
  classification_extraction: tier,
  summarisation: tier,
  code_generation: tier,
  rag_qa: tier,
  agentic: tier,
});

const catalog: ModelCatalog = {
  models: [
    {
      id: "frontier",
      provider: "anthropic",
      displayName: "Frontier",
      inputPerM: 10,
      outputPerM: 40,
      cachedInputPerM: 1,
      cacheWritePerM: 12.5,
      batchDiscount: 0.5,
    },
    {
      id: "mid",
      provider: "openai",
      displayName: "Mid",
      inputPerM: 2,
      outputPerM: 8,
      cachedInputPerM: 0.2,
      batchDiscount: 0.5,
    },
    {
      id: "small",
      provider: "google",
      displayName: "Small",
      inputPerM: 0.2,
      outputPerM: 0.8,
      cachedInputPerM: 0.02,
      batchDiscount: 0.5,
    },
    { id: "nocache", provider: "mistral", displayName: "No Cache", inputPerM: 1, outputPerM: 4 },
  ],
  tiers: {
    frontier: allTasks(1),
    mid: allTasks(2),
    small: allTasks(3),
    nocache: allTasks(2),
  },
};

const baseLine: WorkloadLine = {
  id: "l1",
  label: "Support bot",
  modelId: "frontier",
  requestsPerMonth: 100_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.6,
  batchableShare: 0.2,
};

describe("monthlyCost", () => {
  it("prices the cached prefix at the cache-read rate, with 10% cache writes", () => {
    // 1M input tokens, half is prefix: 0.5M × $10 = $5 uncached
    // prefix: 0.5M × (0.9 × $1 read + 0.1 × $12.5 write) = $1.075
    const cost = monthlyCost(
      { requestsPerMonth: 1_000, avgInputTokens: 1_000, avgOutputTokens: 0, cachedPrefixShare: 0.5, batchableShare: 0 },
      catalog.models[0],
      { useCaching: true, useBatch: false },
    );
    expect(cost).toBeCloseTo(6.075, 10);
  });

  it("applies the batch discount only to the share of traffic that can wait", () => {
    // $10 list; half the traffic at 50% off → $7.50
    const cost = monthlyCost(
      { requestsPerMonth: 1_000, avgInputTokens: 1_000, avgOutputTokens: 0, cachedPrefixShare: 0, batchableShare: 0.5 },
      catalog.models[0],
      { useCaching: false, useBatch: true },
    );
    expect(cost).toBeCloseTo(7.5, 10);
  });
});

describe("analyseLine", () => {
  it("never double-counts: lever savings add up exactly to current − optimised", () => {
    const a = analyseLine(baseLine, catalog);
    const sumOfSteps = a.steps.reduce((s, step) => s + step.saving, 0);
    expect(sumOfSteps).toBeCloseTo(a.currentCost - a.optimisedCost, 8);
    expect(a.steps.map((s) => s.lever)).toEqual([...LEVER_ORDER]);
    for (const step of a.steps) expect(step.saving).toBeGreaterThanOrEqual(0);
  });

  it("picks the downgrade target by cost after caching and batch, not list price", () => {
    // "No Cache" is cheaper at list price, but with a 90% repeated prefix
    // "Mid" ends up cheaper once its cache and batch prices apply.
    const a = analyseLine({ ...baseLine, cachedPrefixShare: 0.9 }, catalog);
    expect(a.recommendedModelId).toBe("mid");
    expect(analyseLine({ ...baseLine, cachedPrefixShare: 0 }, catalog).recommendedModelId).toBe(
      "nocache",
    );
  });

  it("measures caching on the recommended model, not the one being replaced", () => {
    const a = analyseLine(baseLine, {
      ...catalog,
      models: catalog.models.filter((m) => m.id !== "nocache"),
    });
    const caching = a.steps.find((s) => s.lever === "caching")!;
    // Caching savings computed on the old frontier model would be far larger.
    const cachingOnOldModel =
      monthlyCost(baseLine, catalog.models[0], { useCaching: false, useBatch: false }) -
      monthlyCost(baseLine, catalog.models[0], { useCaching: true, useBatch: false });
    expect(a.recommendedModelId).toBe("mid");
    expect(caching.saving).toBeLessThan(cachingOnOldModel);
  });

  it("keeps a 'must stay frontier' line on a tier-1 primary model", () => {
    const a = analyseLine({ ...baseLine, quality: "must_stay_frontier" }, catalog);
    expect(a.recommendedModelId).toBe("frontier");
    expect(a.steps.find((s) => s.lever === "downgrade")!.applied).toBe(false);
    expect(a.topOptions.every((o) => o.tier === 1)).toBe(true);
  });

  it("goes straight to the cheapest model for 'cheapest that works' and skips routing", () => {
    const a = analyseLine({ ...baseLine, quality: "cheapest_that_works" }, catalog);
    expect(a.recommendedModelId).toBe("small");
    expect(a.routedModelId).toBeNull();
  });

  it("skips caching and batch, at zero saving, on a model that offers neither", () => {
    const a = analyseLine(
      { ...baseLine, modelId: "nocache", quality: "must_stay_frontier" },
      { ...catalog, models: catalog.models.filter((m) => m.id === "nocache") },
    );
    const caching = a.steps.find((s) => s.lever === "caching")!;
    const batch = a.steps.find((s) => s.lever === "batch")!;
    expect(caching).toMatchObject({ applied: false, saving: 0 });
    expect(batch).toMatchObject({ applied: false, saving: 0 });
  });

  it("throws on an unknown model instead of guessing a price", () => {
    expect(() => analyseLine({ ...baseLine, modelId: "gpt-imaginary" }, catalog)).toThrow(
      /Unknown model/,
    );
  });
});

describe("analyseWorkload", () => {
  it("totals lines, annualises ×12, and splits savings by lever without overlap", () => {
    const lines = [baseLine, { ...baseLine, id: "l2", taskType: "summarisation" as const, batchableShare: 1 }];
    const w = analyseWorkload(lines, catalog);
    expect(w.annualSaving).toBeCloseTo(w.monthlySaving * 12, 8);
    const leverSum = Object.values(w.savingByLever).reduce((s, v) => s + v, 0);
    expect(leverSum).toBeCloseTo(w.monthlySaving, 8);
    expect(w.currentMonthly).toBeCloseTo(
      w.lines.reduce((s, l) => s + l.currentCost, 0),
      8,
    );
  });
});
