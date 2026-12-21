import type { ModelCatalog } from "@/lib/engine/types";

/**
 * Known upcoming price changes and cross-provider caveats sourced directly
 * from src/lib/data/models.ts and PRICING_SOURCES.md.
 */
export const PROJECTED_2027_DATE = "2027-01-01";
export const GEMINI_FLASH_ID = "gemini-3.8-flash";

/**
 * Gemini 3.8 Flash introductory pricing ends 2026-12-31 and doubles on
 * 2027-01-01 (from $0.75 / $3.75 / $0.075 cached to $1.50 / $7.50 / $0.15 cached).
 */
export function withProjected2027Pricing(catalog: ModelCatalog): ModelCatalog {
  return {
    ...catalog,
    models: catalog.models.map((m) =>
      m.id === GEMINI_FLASH_ID
        ? {
            ...m,
            inputPerM: 1.5,
            outputPerM: 7.5,
            cachedInputPerM: 0.15,
          }
        : m,
    ),
  };
}

/**
 * Claude 4.7+ models use a newer tokenizer that counts roughly 30% more tokens
 * for the same text compared with earlier tokenizers (noted in BUILD_LOG.md).
 */
export const CLAUDE_47_PLUS_IDS = new Set([
  "claude-fable-5.2",
  "claude-opus-5.5",
  "claude-sonnet-5.5",
  "claude-haiku-5.5",
]);

export const CLAUDE_TOKENIZER_MULTIPLIER = 1.3;

export function isClaude47Plus(modelId: string): boolean {
  return CLAUDE_47_PLUS_IDS.has(modelId);
}
