import { describe, expect, it } from "vitest";
import { PROVIDERS } from "@/lib/engine/types";
import { MODELS } from "./models";

describe("model price table", () => {
  it("has unique ids and sane, positive prices", () => {
    const ids = MODELS.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const m of MODELS) {
      expect(m.inputPerM, m.id).toBeGreaterThan(0);
      expect(m.outputPerM, m.id).toBeGreaterThan(0);
      if (m.cachedInputPerM !== undefined) {
        // A cache read is always cheaper than a normal input token.
        expect(m.cachedInputPerM, m.id).toBeLessThan(m.inputPerM);
      }
      if (m.batchDiscount !== undefined) {
        expect(m.batchDiscount, m.id).toBeGreaterThan(0);
        expect(m.batchDiscount, m.id).toBeLessThan(1);
      }
    }
  });

  it("covers all six providers required by the brief", () => {
    const providers = new Set(MODELS.map((m) => m.provider));
    for (const p of PROVIDERS) expect(providers.has(p), p).toBe(true);
  });
});

describe("tier table", () => {
  it("rates every priced model, and only priced models", async () => {
    const { TIERS } = await import("./tiers");
    const priced = new Set(MODELS.map((m) => m.id));
    for (const id of Object.keys(TIERS)) expect(priced.has(id), id).toBe(true);
    for (const id of priced) expect(TIERS[id], id).toBeDefined();
  });

  it("has at least one frontier and one budget model for every task type", async () => {
    const { TIERS } = await import("./tiers");
    const { TASK_TYPES } = await import("@/lib/engine/types");
    for (const task of TASK_TYPES) {
      const tiers = Object.values(TIERS).map((t) => t[task]);
      expect(tiers, task).toContain(1);
      expect(tiers, task).toContain(3);
    }
  });
});
