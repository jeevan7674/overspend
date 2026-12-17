# Pricing sources

Every price in `src/lib/data/models.ts`, with the official page it comes from and the date it was checked. All prices are USD per 1M tokens at the standard (pay-as-you-go) tier, for short-context prompts.

How the engine uses these:
- **Cached input** is the price of a cache hit. Where a provider charges extra to *write* the cache, that price is listed and used for the assumed 10% of prefix reads that miss. Otherwise cache writes are priced at the normal input rate.
- **Batch** is only applied where the provider's own page lists batch prices. Where it doesn't, the batch lever is skipped for that model.

## OpenAI
Source: https://developers.openai.com/api/docs/pricing (Standard and Batch tabs, short context)
- gpt-6.3-astra: input $8.00 / cached input $0.40 / cache write (30m) $10.00 / output $40.00 — checked 2026-12-17
- gpt-6.2-sol: input $2.00 / cached input $0.10 / cache write (30m) $2.50 / output $10.00 — checked 2026-12-17
- gpt-6.1-terra: input $1.00 / cached input $0.05 / cache write (30m) $1.25 / output $5.00 — checked 2026-12-17
- gpt-6-luna: input $0.10 / cached input $0.01 / cache write (30m) $0.125 / output $0.50 — checked 2026-12-17
- Batch: each GPT-6 model above is listed at 50% of its standard input, cached input, cache-write and output price on the Batch tab — checked 2026-12-17

Older models many teams still run. They are not shown on the rendered page above, but are listed in OpenAI's markdown version of the same page:
Source: https://developers.openai.com/api/docs/pricing.md
- gpt-5.4 (<272K): input $2.50 / cached input $0.25 / output $15.00; batch $1.25 / $7.50 — checked 2026-12-17
- gpt-4.1: input $2.00 / cached input $0.50 / output $8.00; batch $1.00 / $4.00 — checked 2026-12-17
- gpt-4o: input $2.50 / cached input $1.25 / output $10.00; batch $1.25 / $5.00 — checked 2026-12-17
- gpt-4o-mini: input $0.15 / cached input $0.075 / output $0.60; batch $0.075 / $0.30 — checked 2026-12-17

## Anthropic
Source: https://platform.claude.com/docs/en/about-claude/pricing
- Claude Fable 5.2: input $8 / output $40 — checked 2026-12-17
- Claude Opus 5.5: input $4 / output $20 — checked 2026-12-17
- Claude Sonnet 5.5: input $2 / output $10 — checked 2026-12-17
- Claude Haiku 5.5 (prompts up to 100,000 tokens): input $0.10 / output $0.50 — checked 2026-12-17
- Claude Sonnet 4.5: input $3 / output $15 — checked 2026-12-17
- Claude Haiku 4.5: input $1 / output $5 — checked 2026-12-17
- Prompt caching (5-minute writes / hits): Fable 5.2 $10 / $0.20; Opus 5.5 $5 / $0.20; Sonnet 5.5 $2.50 / $0.10; Haiku 5.5 $0.125 / $0.01; Sonnet 4.5 $3.75 / $0.30; Haiku 4.5 $1.25 / $0.10 — checked 2026-12-17
- Batch: 50% off both input and output for all models above — checked 2026-12-17
- Known limitation: the same page says Claude 4.7 and later use a newer tokenizer that produces about 30% more tokens for the same text. Token counts are not yet adjusted when comparing Claude with other providers. (To do.)

## Google (Gemini API)
Source: https://aistudio.google.com/docs/pricing (redirected from https://ai.google.dev/gemini-api/docs/pricing; paid tier, prompts ≤ 200k tokens)
- gemini-4-carbon: input $4.00 / output $20.00 / context caching $0.20 (implicit only) — checked 2026-12-17
- gemini-4-neon: input $3.00 / output $15.00 / context caching $0.15 (implicit only) — checked 2026-12-17
- gemini-3.8-flash: input $0.75 / output $3.75 / context caching $0.075 — checked 2026-12-17. **Introductory price through 2026-12-31; $1.50 / $7.50 / $0.15 from 2027-01-01.**
- gemini-3.1-flash-lite: input $0.25 (text) / output $1.50 / context caching $0.025 — checked 2026-12-17
- Batch: "Batch API (50% cost reduction)" on the paid tier — checked 2026-12-17
- Not modelled: explicit context-cache storage ($0.50–$1.00 per 1M tokens per hour). Implicit caching has no storage charge.

## Mistral
Source: https://docs.mistral.ai/inference/pricing (Generalist models, USD, Standard and Batch tabs)
- Mistral Large 4: input $0.70 / cached input $0.07 / output $2.10 — checked 2026-12-17
- Mistral Small 4: input $0.15 / output $0.60 (no cached-input price listed) — checked 2026-12-17
- Ministral 3 (3B): input $0.10 / output $0.10 (no cached-input price listed) — checked 2026-12-17
- Batch: Large 4 $0.35 / $1.05; Small 4 $0.075 / $0.30; Ministral 3 (3B) $0.05 / $0.05 (50% off) — checked 2026-12-17

## DeepSeek
Source: https://api-docs.deepseek.com/quick_start/pricing
- deepseek-v4-pro: input (cache miss) $1.32 / input (cache hit) $0.044 / output $3.96 at peak; half that off-peak — checked 2026-12-17
- deepseek-flash (DeepSeek-V4.1-Flash): input (cache miss) $0.30 / input (cache hit) $0.006 / output $1.20 at peak; half that off-peak — checked 2026-12-17
- The engine uses **peak** prices so savings are never overstated. Peak hours are 01:00–04:00 and 06:00–10:00 UTC, Monday–Friday.
- No batch API listed, so the batch lever is skipped for DeepSeek.

## Open-weight, hosted (Groq)
Source: https://console.groq.com/docs/models (Production Models table)
- openai/gpt-oss-120b: input $0.33 / output $0.71 — checked 2026-12-17
- openai/gpt-oss-20b: input $0.17 / output $0.36 — checked 2026-12-17
- No caching or batch price is listed on this page, so both levers are skipped for these models.
- Note: groq.com/pricing no longer lists per-token prices, and Groq's Llama models are now "Contact Sales", so gpt-oss is the open-weight model with a public price.
