# Retrospective — Overspend

## 1. What went well

- **Pure-function cost engine first:** Keeping `src/lib/engine/` free of React, Next.js, and network code made every pricing rule fast to test and let the exact same engine power the landing page audited bill, the live `/audit` calculator, the `/report/[id]` share page, and the 500-workload invariant fuzz test.
- **Sourced data over memory:** Checking every live pricing page caught stale third-party guides (e.g., Groq's `gpt-oss-120b` pricing, Mistral Large 4 replacing Large 3, and Gemini 3.8 Flash doubling on `2027-01-01`). Turning those into explicit UI alerts (`Results.tsx`, `/models`, and the landing-page strip) made the product immediately useful rather than static.
- **Honest UX & small bundle:** Zero charting libraries (pure CSS waterfall chart), self-hosted variable fonts, and no email wall before results produced strong local Lighthouse mobile scores on `/` (`92 / 100 / 100`) and `/audit` (`98 / 100 / 100`).

## 2. A decision I reversed

**Original design:** Pick the downgrade target model by lowest **list price**.
**Why I reversed it:** A unit test caught a real pricing flaw — a model that looks cheaper at list price but lacks prompt caching can end up **more expensive** than a slightly higher-list-price model that offers 90% cached reads (or batch pricing).
**New design:** `analyseLine` in `src/lib/engine/levers.ts` picks the cheapest eligible model **after applying the user's enabled caching and batch levers**. When a user turns caching or batch off in `AssumptionsBar`, the engine automatically re-picks the best model for the remaining levers.

## 3. Surprises & friction

- **Next.js 16 + `cacheComponents: true`:** Route type generation (`next typegen`) must run before `tsc --noEmit`, `runtime` segment exports are disallowed with `cacheComponents`, and dynamic data reads on `/report/[id]` must be wrapped in `<Suspense>`.
- **Tooling pins on Windows:** Vitest 5 required `@types/node` 22+, `eslint-config-next` required pinning ESLint 9 instead of ESLint 10, and `.gitattributes` was needed to keep LF line endings clean.
- **Offline builds & OG fonts:** Google Fonts broke network-free builds, so fonts were self-hosted as `.woff2` in `src/fonts/`. Satori (`next/og`) does not read `.woff2`, so the dynamic OG image uses Satori's built-in sans font to stay offline-safe.
- **Arena bot checks & missing classification leaderboards:** Only directly readable Arena/Artificial Analysis pages were cited in `MODEL_TIERS.md`. Classification has no public leaderboard, so placements are explicitly marked as judgement calls rather than pretended benchmarks.
- **Cross-provider tokenizers:** Claude 4.7+ counts roughly `~30%` more tokens for the same text; initially logged as a caveat on Day 2, later exposed as an explicit opt-in toggle (`adjustClaudeTokenizer`) with a clear inline warning.

## 4. What I'd build next (with another week)

- **Client-side billing CSV importer** (OpenAI / Anthropic usage exports parsed in the browser) so teams don't have to estimate average tokens manually.
- **Automated weekly pricing diff job** in GitHub Actions that checks provider pages and triggers price-drop emails to the `<$50/mo` `price_drop_alert` list.
- **Request-level token/prompt diagnostics** (detecting repeated system prompts, retry loops, and dev/testing spikes) — directly suggested during customer-discovery prep.
- **Playwright E2E tests** covering the plain-English intake → review-and-edit → calculate → share report flow against mocked LLM/Supabase endpoints.

## 5. How AI tools were used

AI coding assistants (Claude and Antigravity/Gemini) were used during this build to:
- Summarise the assignment brief and structure the 6-day plan (`BUILD_LOG.md`).
- Scaffold boilerplate components, API Route Handlers, Zod schemas, CSS styles, and unit/invariant tests, and draft initial documentation (`GTM.md`, `UNIT_ECONOMICS.md`, `METRICS.md`, `PROMPTS.md`, `ARCHITECTURE.md`, `TESTS.md`, `RETRO.md`).
- Debug Next.js 16 build/lint issues (e.g., `react-hooks/immutability` in `LeverChart.tsx`, hydration attributes from browser extensions, and `cacheComponents` `<Suspense>` requirements).

Every cost-engine formula, invariant test, data test, lint/typecheck/build run, and submission decision was verified locally against real official pricing sources and test output. *(Add any personal notes on what you edited, rejected, or rewrote manually before submitting.)*

## 6. Submission honesty check

- Real customer interviews in `CUSTOMER_CONVERSATIONS.md` must come from actual completed conversations before final submission — never sample or fabricated quotes.
- Local-dev fallbacks (temp-file DB, in-memory limiter, manual intake fallback) are labelled transparently in code, UI, and `README.md`; production requires setting the keys in `.env.example` and running `supabase/schema.sql`.
