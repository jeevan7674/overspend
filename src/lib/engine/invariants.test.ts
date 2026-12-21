import { describe, expect, it } from "vitest";
import { MODELS } from "@/lib/data/models";
import {
  CLAUDE_TOKENIZER_MULTIPLIER,
  GEMINI_FLASH_ID,
  withProjected2027Pricing,
} from "@/lib/data/pricing-alerts";
import { TIERS } from "@/lib/data/tiers";
import { MAX_TIER_FOR_QUALITY } from "./assumptions";
import { analyseLine, LEVER_ORDER, type Lever } from "./levers";
import { QUALITY_NEEDS, TASK_TYPES, type WorkloadLine } from "./types";

const CATALOG = { models: MODELS, tiers: TIERS };

/** Simple deterministic PRNG so fuzz tests reproduce identically on every CI run. */
function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("cost engine invariants across 500 generated workloads", () => {
  it("never double-counts, never increases cost, and respects disabled levers & quality tiers", () => {
    const rand = mulberry32(20261220);

    for (let i = 0; i < 500; i++) {
      const model = MODELS[Math.floor(rand() * MODELS.length)];
      const taskType = TASK_TYPES[Math.floor(rand() * TASK_TYPES.length)];
      const quality = QUALITY_NEEDS[Math.floor(rand() * QUALITY_NEEDS.length)];
      const line: WorkloadLine = {
        id: `fuzz-${i}`,
        label: `Generated workload ${i}`,
        modelId: model.id,
        requestsPerMonth: Math.floor(rand() * 500_000),
        avgInputTokens: Math.floor(rand() * 8_000),
        avgOutputTokens: Math.floor(rand() * 2_000),
        taskType,
        quality,
        cachedPrefixShare: rand(),
        batchableShare: rand(),
      };

      const enabledLevers: Partial<Record<Lever, boolean>> = {};
      for (const lever of LEVER_ORDER) {
        enabledLevers[lever] = rand() > 0.35;
      }
      const cacheHitRate = Math.round(rand() * 20) / 20;
      const adjustClaudeTokenizer = rand() > 0.5;
      const catalog = rand() > 0.5 ? withProjected2027Pricing(CATALOG) : CATALOG;

      const result = analyseLine(line, catalog, {
        enabledLevers,
        cacheHitRate,
        adjustClaudeTokenizer,
      });

      const stepSum = result.steps.reduce((acc, s) => acc + s.saving, 0);
      expect(result.optimisedCost).toBeGreaterThanOrEqual(0);
      expect(result.optimisedCost).toBeLessThanOrEqual(result.currentCost + 1e-6);
      expect(result.totalSaving).toBeGreaterThanOrEqual(-1e-6);
      expect(stepSum).toBeCloseTo(result.totalSaving, 6);

      for (const step of result.steps) {
        expect(step.saving).toBeGreaterThanOrEqual(0);
        if (!enabledLevers[step.lever]) {
          expect(step.applied).toBe(false);
          expect(step.saving).toBe(0);
        }
      }

      if (enabledLevers.downgrade && result.recommendedModelId !== model.id) {
        const tier = catalog.tiers[result.recommendedModelId]?.[taskType];
        expect(tier).toBeDefined();
        expect(tier!).toBeLessThanOrEqual(MAX_TIER_FOR_QUALITY[quality]);
      }
    }
  });
});

describe("2027 pricing projection and Claude tokenizer adjustment", () => {
  it("doubles Gemini 3.8 Flash baseline cost under projected Jan 1, 2027 pricing", () => {
    const line: WorkloadLine = {
      id: "gem-2027",
      label: "Gemini Flash workload",
      modelId: GEMINI_FLASH_ID,
      requestsPerMonth: 100_000,
      avgInputTokens: 1_000,
      avgOutputTokens: 500,
      taskType: "chat",
      quality: "must_stay_frontier",
      cachedPrefixShare: 0.5,
      batchableShare: 0,
    };
    const now = analyseLine(line, CATALOG);
    const nextYear = analyseLine(line, withProjected2027Pricing(CATALOG));
    expect(nextYear.currentCost).toBeCloseTo(now.currentCost * 2, 6);
  });

  it("adds exactly 30% to Claude 4.7+ list cost when tokenizer adjustment is enabled", () => {
    const claudeLine: WorkloadLine = {
      id: "claude-tok",
      label: "Claude Sonnet 5.5",
      modelId: "claude-sonnet-5.5",
      requestsPerMonth: 50_000,
      avgInputTokens: 2_000,
      avgOutputTokens: 500,
      taskType: "code_generation",
      quality: "must_stay_frontier",
      cachedPrefixShare: 0,
      batchableShare: 0,
    };
    const base = analyseLine(claudeLine, CATALOG, { adjustClaudeTokenizer: false });
    const adjusted = analyseLine(claudeLine, CATALOG, { adjustClaudeTokenizer: true });
    expect(adjusted.currentCost).toBeCloseTo(base.currentCost * CLAUDE_TOKENIZER_MULTIPLIER, 6);

    const gptLine: WorkloadLine = { ...claudeLine, id: "gpt-tok", modelId: "gpt-4o" };
    const gptBase = analyseLine(gptLine, CATALOG, { adjustClaudeTokenizer: false });
    const gptAdj = analyseLine(gptLine, CATALOG, { adjustClaudeTokenizer: true });
    expect(gptAdj.currentCost).toBeCloseTo(gptBase.currentCost, 6);
  });
});
