import { describe, expect, it } from "vitest";
import { workloadLineSchema } from "./workload";

const validLine = {
  id: "line-1",
  label: "Support chatbot",
  modelId: "test-model",
  requestsPerMonth: 40_000,
  avgInputTokens: 2_000,
  avgOutputTokens: 300,
  taskType: "chat",
  quality: "good_enough",
  cachedPrefixShare: 0.6,
  batchableShare: 0,
};

describe("workloadLineSchema", () => {
  it("accepts a well-formed workload line", () => {
    expect(workloadLineSchema.safeParse(validLine).success).toBe(true);
  });

  it("rejects shares outside 0–1 and unknown task types", () => {
    expect(
      workloadLineSchema.safeParse({ ...validLine, cachedPrefixShare: 1.5 }).success,
    ).toBe(false);
    expect(
      workloadLineSchema.safeParse({ ...validLine, taskType: "poetry" }).success,
    ).toBe(false);
  });

  it("rejects numbers sent as strings (LLM output must be typed correctly)", () => {
    expect(
      workloadLineSchema.safeParse({ ...validLine, requestsPerMonth: "40000" }).success,
    ).toBe(false);
  });
});
