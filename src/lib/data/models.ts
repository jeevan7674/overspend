import type { ModelPrice } from "@/lib/engine/types";

/**
 * Official list prices, USD per 1M tokens, standard tier, short-context prompts.
 * Every number here must match a row in PRICING_SOURCES.md (URL + date checked).
 *
 * Conventions:
 * - cachedInputPerM: price of a cache hit / cached input read.
 * - cacheWritePerM: only set where the provider charges extra to write the cache.
 *   Left undefined, cache writes are priced at the normal input rate.
 * - batchDiscount: only set where the provider's own page lists a batch price.
 */
export const PRICES_CHECKED_ON = "2026-12-17";

export const MODELS: ModelPrice[] = [
  // ── OpenAI ─────────────────────────────────────────────────────────────
  { id: "gpt-6.3-astra", provider: "openai", displayName: "GPT-6.3 Astra", inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.4, cacheWritePerM: 10, batchDiscount: 0.5 },
  { id: "gpt-6.2-sol", provider: "openai", displayName: "GPT-6.2 Sol", inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5 },
  { id: "gpt-6.1-terra", provider: "openai", displayName: "GPT-6.1 Terra", inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.05, cacheWritePerM: 1.25, batchDiscount: 0.5 },
  { id: "gpt-6-luna", provider: "openai", displayName: "GPT-6 Luna", inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, cacheWritePerM: 0.125, batchDiscount: 0.5 },
  // Older models many teams still run in production (input only; also valid targets).
  { id: "gpt-5.4", provider: "openai", displayName: "GPT-5.4", inputPerM: 2.5, outputPerM: 15, cachedInputPerM: 0.25, batchDiscount: 0.5 },
  { id: "gpt-4.1", provider: "openai", displayName: "GPT-4.1", inputPerM: 2, outputPerM: 8, cachedInputPerM: 0.5, batchDiscount: 0.5 },
  { id: "gpt-4o", provider: "openai", displayName: "GPT-4o", inputPerM: 2.5, outputPerM: 10, cachedInputPerM: 1.25, batchDiscount: 0.5 },
  { id: "gpt-4o-mini", provider: "openai", displayName: "GPT-4o mini", inputPerM: 0.15, outputPerM: 0.6, cachedInputPerM: 0.075, batchDiscount: 0.5 },

  // ── Anthropic (cache writes = 5-minute TTL) ────────────────────────────
  { id: "claude-fable-5.2", provider: "anthropic", displayName: "Claude Fable 5.2", inputPerM: 8, outputPerM: 40, cachedInputPerM: 0.2, cacheWritePerM: 10, batchDiscount: 0.5 },
  { id: "claude-opus-5.5", provider: "anthropic", displayName: "Claude Opus 5.5", inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, cacheWritePerM: 5, batchDiscount: 0.5 },
  { id: "claude-sonnet-5.5", provider: "anthropic", displayName: "Claude Sonnet 5.5", inputPerM: 2, outputPerM: 10, cachedInputPerM: 0.1, cacheWritePerM: 2.5, batchDiscount: 0.5 },
  // Haiku 5.5 price applies to prompts up to 100,000 tokens.
  { id: "claude-haiku-5.5", provider: "anthropic", displayName: "Claude Haiku 5.5", inputPerM: 0.1, outputPerM: 0.5, cachedInputPerM: 0.01, cacheWritePerM: 0.125, batchDiscount: 0.5 },
  { id: "claude-sonnet-4.5", provider: "anthropic", displayName: "Claude Sonnet 4.5", inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.3, cacheWritePerM: 3.75, batchDiscount: 0.5 },
  { id: "claude-haiku-4.5", provider: "anthropic", displayName: "Claude Haiku 4.5", inputPerM: 1, outputPerM: 5, cachedInputPerM: 0.1, cacheWritePerM: 1.25, batchDiscount: 0.5 },

  // ── Google Gemini (prompts ≤ 200k tokens; cache storage per hour not modelled) ─
  { id: "gemini-4-carbon", provider: "google", displayName: "Gemini 4 Carbon", inputPerM: 4, outputPerM: 20, cachedInputPerM: 0.2, batchDiscount: 0.5 },
  { id: "gemini-4-neon", provider: "google", displayName: "Gemini 4 Neon", inputPerM: 3, outputPerM: 15, cachedInputPerM: 0.15, batchDiscount: 0.5 },
  // Introductory price through 2026-12-31; doubles to $1.50 / $7.50 on 2027-01-01.
  { id: "gemini-3.8-flash", provider: "google", displayName: "Gemini 3.8 Flash", inputPerM: 0.75, outputPerM: 3.75, cachedInputPerM: 0.075, batchDiscount: 0.5 },
  { id: "gemini-3.1-flash-lite", provider: "google", displayName: "Gemini 3.1 Flash-Lite", inputPerM: 0.25, outputPerM: 1.5, cachedInputPerM: 0.025, batchDiscount: 0.5 },

  // ── Mistral ────────────────────────────────────────────────────────────
  { id: "mistral-large-4", provider: "mistral", displayName: "Mistral Large 4", inputPerM: 0.7, outputPerM: 2.1, cachedInputPerM: 0.07, batchDiscount: 0.5 },
  { id: "mistral-small-4", provider: "mistral", displayName: "Mistral Small 4", inputPerM: 0.15, outputPerM: 0.6, batchDiscount: 0.5 },
  { id: "ministral-3-3b", provider: "mistral", displayName: "Ministral 3 (3B)", inputPerM: 0.1, outputPerM: 0.1, batchDiscount: 0.5 },

  // ── DeepSeek (peak-hour prices; off-peak is half. No batch API listed) ──
  { id: "deepseek-v4-pro", provider: "deepseek", displayName: "DeepSeek V4 Pro", inputPerM: 1.32, outputPerM: 3.96, cachedInputPerM: 0.044 },
  { id: "deepseek-flash", provider: "deepseek", displayName: "DeepSeek V4.1 Flash", inputPerM: 0.3, outputPerM: 1.2, cachedInputPerM: 0.006 },

  // ── Open-weight on Groq (no caching or batch price on the models page) ─
  { id: "groq-gpt-oss-120b", provider: "open_weight_hosted", displayName: "gpt-oss-120b on Groq", inputPerM: 0.33, outputPerM: 0.71 },
  { id: "groq-gpt-oss-20b", provider: "open_weight_hosted", displayName: "gpt-oss-20b on Groq", inputPerM: 0.17, outputPerM: 0.36 },
];
