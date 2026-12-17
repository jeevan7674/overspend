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
