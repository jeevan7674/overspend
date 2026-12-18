import { describe, expect, it } from "vitest";
import { blankLine, parseForm } from "./workload-form";

const filled = {
  ...blankLine("a"),
  label: "Support bot",
  requestsPerMonth: "40,000",
  avgInputTokens: "3000",
  avgOutputTokens: "400",
  cachedPrefixPct: "70",
  batchablePct: "0",
};

describe("parseForm", () => {
  it("turns typed strings into a validated workload line (commas, percentages)", () => {
    const result = parseForm([filled]);
    expect(result.ok).toBe(true);
    expect(result.lines[0]).toMatchObject({
      requestsPerMonth: 40_000,
      avgInputTokens: 3_000,
      cachedPrefixShare: 0.7,
      batchableShare: 0,
    });
  });

  it("reports a plain-English error on the exact field, and never passes NaN on", () => {
    const result = parseForm([filled, { ...filled, id: "b", requestsPerMonth: "", cachedPrefixPct: "150" }]);
    expect(result.ok).toBe(false);
    // The valid line still goes through, so one half-typed line doesn't hide all results.
    expect(result.lines.map((l) => l.id)).toEqual(["a"]);
    expect(result.errors[0]).toEqual({});
    expect(result.errors[1].requestsPerMonth).toMatch(/whole number/);
    expect(result.errors[1].cachedPrefixPct).toMatch(/0 to 100/);
  });
});
