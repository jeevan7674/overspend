# Tests — Overspend

Run the full test suite with:

```bash
npm test          # single run (Vitest 5)
npm run test:watch
```

CI (`.github/workflows/ci.yml`) runs `lint`, `typecheck` (`next typegen && tsc --noEmit`), `test`, and `build` on every push.

## Summary

- **9 test files / 35 tests passing** (exceeds the brief's minimum of 8 total, 5 cost-engine, and 2 LLM-output checks).
- **Cost engine & invariants:** 16 tests (including 500 deterministically fuzzed workloads).
- **LLM intake & schema validation:** 8 tests.
- **Catalog integrity, form parsing, security caps & PII stripping:** 11 tests.

## Test catalog

### 1. Cost engine — `src/lib/engine/cost.test.ts` (3 tests)
- `prices input and output tokens per 1M at list price`
- `returns zero for a workload with no requests`
- `rejects negative or non-finite inputs instead of returning a wrong number`

### 2. Five savings levers & ordering — `src/lib/engine/levers.test.ts` (10 tests)
- `prices the cached prefix at the cache-read rate, with 10% cache writes`
- `applies the batch discount only to the share of traffic that can wait`
- `never double-counts: lever savings add up exactly to current − optimised`
- `picks the downgrade target by cost after caching and batch, not list price`
- `measures caching on the recommended model, not the one being replaced`
- `keeps a 'must stay frontier' line on a tier-1 primary model`
- `goes straight to the cheapest model for 'cheapest that works' and skips routing`
- `skips caching and batch, at zero saving, on a model that offers neither`
- `throws on an unknown model instead of guessing a price`
- `totals lines, annualises ×12, and splits savings by lever without overlap`

### 3. Property-based invariants, 2027 pricing & tokenizer — `src/lib/engine/invariants.test.ts` (3 tests)
- `never double-counts, never increases cost, and respects disabled levers & quality tiers` *(500 deterministic pseudo-random workloads via `mulberry32(20261220)` across all 25 models, 6 task types, 3 quality needs, random lever toggles, cache hit rates, 2027 projected pricing, and Claude tokenizer flags)*
- `doubles Gemini 3.8 Flash baseline cost under projected Jan 1, 2027 pricing`
- `adds exactly 30% to Claude 4.7+ list cost when tokenizer adjustment is enabled` *(and leaves non-Claude models unchanged)*

### 4. LLM structured output validation — `src/lib/schema/intake.test.ts` (5 tests)
- `rejects empty or overly long descriptions` *(enforces `MAX_INTAKE_CHARS = 2,000`)*
- `accepts valid JSON wrapped in markdown fences and preserves inferredFields`
- `rejects malformed JSON, empty lines, invalid task types, and out-of-range numbers`
- `defaults unknown model IDs to gpt-4o, flags modelId as inferred, and returns a warning`
- `rounds fractional token and request counts returned by the LLM`

### 5. Shared workload Zod schema — `src/lib/schema/workload.test.ts` (3 tests)
- `accepts a well-formed workload line`
- `rejects shares outside 0–1 and unknown task types`
- `rejects numbers sent as strings (LLM output must be typed correctly)`

### 6. Model & tier catalog integrity — `src/lib/data/models.test.ts` (4 tests)
- `has unique ids and sane, positive prices`
- `covers all six providers required by the brief`
- `rates every priced model, and only priced models`
- `has at least one frontier and one budget model for every task type`

### 7. Manual form parsing — `src/lib/workload-form.test.ts` (2 tests)
- `turns typed strings into a validated workload line (commas, percentages)`
- `reports a plain-English error on the exact field, and never passes NaN on`

### 8. Rate limiting & `$5/day` budget cap — `src/lib/security/limits.test.ts` (3 tests)
- `enforces per-IP request limits within the window`
- `never allows total daily LLM reservations past the configured budget cap`
- `reconciles reserved budget down to actual spend (including $0 on provider failure)`

### 9. Persistence & PII stripping — `src/lib/db/store.test.ts` (2 tests)
- `stores a lead with email and company but never returns PII from getPublicReport`
- `rejects malformed report ids cleanly`
