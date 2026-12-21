# Architecture — Overspend

Overspend is a Next.js 16 (App Router) + TypeScript web application designed around one strict boundary: **AI only extracts messy text into draft form fields. Every price, saving, chart, and shared report comes from deterministic, tested code.**

## 1. High-level data flow

```mermaid
flowchart LR
  U["Visitor"] --> LP["/ (Audited Bill, static)"]
  U --> AUDIT["/audit (Calculator + Presets)"]
  U --> MODELS["/models (Pricing & Tiers Explorer)"]

  AUDIT -- "Optional plain English\n(<= 2,000 chars)" --> INTAKE["POST /api/intake"]
  INTAKE --> RL["Rate limit & $5/day cap\n(Upstash Redis / memory)"]
  INTAKE --> LLM["Gemini 3.1 Flash-Lite\nor GPT-6 Luna (JSON mode)"]
  LLM --> ZOD["Zod validation + modelId check\n(inferredFields flagged)"]
  ZOD -- "Review & edit first" --> AUDIT

  AUDIT --> ENG["Pure TS Cost Engine\n(src/lib/engine/*)"]
  DATA["models.ts + tiers.ts\n+ pricing-alerts.ts"] --> ENG
  ENG --> RES["Results, Waterfall Chart,\nTop-3, 2027 Alert, CFO Memo"]

  RES -- "Email optional" --> REPORTS["POST /api/reports"]
  RES -- "Post-results lead" --> LEADS["POST /api/leads"]
  REPORTS --> DB["Supabase Postgres\n(RLS enabled)"]
  LEADS --> DB
  LEADS --> EMAIL["Resend Email API"]

  DB --> SHARE["/report/[id]\n(PII stripped server-side)"]
  DB --> OG["/report/[id]/opengraph-image\n(next/og 1200x630 PNG)"]
```

## 2. Module boundaries

| Directory / File | Responsibility | Runs where |
| --- | --- | --- |
| `src/lib/engine/` | Pure cost calculation (`monthlyListCost`, `monthlyCost`), fixed-order 5-lever engine (`analyseLine`, `analyseWorkload`), assumptions (`assumptions.ts`). Zero framework or network imports. | Browser + Server |
| `src/lib/data/` | Official pricing (`models.ts`), sourced quality tiers (`tiers.ts`), Jan 1, 2027 projection & Claude 4.7+ tokenizer constants (`pricing-alerts.ts`), sample bills (`presets.ts`). | Browser + Server |
| `src/lib/schema/` | Shared Zod schemas for workload lines (`workload.ts`), LLM intake input/output (`intake.ts`), and report/lead payloads (`lead.ts`). | Browser + Server |
| `src/lib/intake/` | Single-source-of-truth extraction prompt (`prompt.ts`) and Gemini/OpenAI REST client (`provider.ts`) with 12s timeout and zero prompt logging. | Server only |
| `src/lib/security/limits.ts` | SHA-256 IP hashing, fixed-window per-IP rate limiting, and atomic micro-dollar daily LLM spend reservation/reconciliation (`<= $5.00/day`). | Server only |
| `src/lib/db/store.ts` | Supabase PostgREST repository with strict `PublicReport` projection (strips `email`, `company`, `ipHash`). Recomputes analysis from stored lines on read. | Server only |
| `src/lib/email/resend.ts` | Transactional email sending via Resend REST API with segmented copy (`meterline_cta`, `report_link`, `price_drop_alert`). | Server only |
| `src/components/` | Audited bill hero, plain-English intake review panel, sample presets, interactive assumptions bar, multi-line calculator, pure CSS waterfall chart, top-3 options, CFO memo / print export, lead capture, models explorer. | Client / Server |
| `src/app/` | App Router pages (`/`, `/audit`, `/models`, `/report/[id]`), dynamic OG image (`/report/[id]/opengraph-image.tsx`), and API Route Handlers. | Server |

## 3. Fixed lever ordering (why no saving is double-counted)

Levers execute in strict sequence inside `src/lib/engine/levers.ts`. Each lever's saving is measured as `costBefore - costAfter` against the plan state left by the previous lever:

1. **Downgrade (`downgrade`)**: selects the eligible model (tier meeting the user's `quality` bar) with the **lowest cost after the enabled caching and batch levers**, not simply the lowest list price.
2. **Routing (`routing`)**: moves an assumed task-dependent share (`ROUTABLE_SHARE`, e.g., `10%` agentic to `40%` classification) of easy requests to the cheapest tiered model. Skipped when `quality === "cheapest_that_works"` or no cheaper model exists.
3. **Prompt caching (`caching`)**: prices the repeated prefix at `cachedInputPerM` for `cacheHitRate` (default `90%`) and at `cacheWritePerM ?? inputPerM` for the remaining `10%` cache writes.
4. **Batch pricing (`batch`)**: applies the provider's `batchDiscount` (typically `50%`) to the `batchableShare` of traffic.
5. **Meterline committed capacity (`committed`)**: applies a flat `20%` discount last, on whatever spend remains.

If a lever would not reduce cost, it is skipped (`applied: false, saving: 0`). Disabled levers in `AnalysisOptions.enabledLevers` also record `applied: false, saving: 0`, and `downgrade` re-evaluates optimal model selection using only the enabled levers.

**Invariant:** `sum(step.saving) === currentCost - optimisedCost` for every line, proven by unit tests and 500 fuzz-generated workloads (`src/lib/engine/invariants.test.ts`).

## 4. Abuse prevention, cost caps & privacy

- **Input caps:** `MAX_INTAKE_CHARS = 2,000` enforced client-side and via Zod server-side; `MAX_INTAKE_OUTPUT_TOKENS = 1,200`; `12,000 ms` `AbortController` timeout.
- **Per-IP rate limits:** `10/hour` on `/api/intake`, `15/hour` on `/api/reports`, `10/hour` on `/api/leads` keyed by salted SHA-256 hash (`IP_HASH_SALT`) — raw IPs are never persisted.
- **`$5/day` hard LLM spend cap:** integer micro-dollars (`$1 = 1,000,000`) stored under `llm_spend_micros:YYYY-MM-DD`. Before calling Gemini/OpenAI, the server reserves `$0.005`/call (more than 2× worst-case `gemini-3.1-flash-lite` cost). If the reservation would cross `DAILY_LLM_BUDGET_USD` (clamped `<= 5`), it rolls back and returns `429`. Afterward, it reconciles to actual token usage (or `$0` on failure).
- **Zero prompt retention:** `/api/intake` never writes `description` to logs or the database.
- **PII-free public reports:** `reports` and `leads` are separate Supabase tables with Row Level Security enabled and no public policies (`supabase/schema.sql`). Only the server service role reads `reports`, and `PublicReport` projects only `id`, `createdAt`, `pricesCheckedOn`, `lines`, and recomputed `analysis`.

## 5. Graceful local-dev fallbacks

To keep local review and CI builds effortless without leaking secrets:
- No `GEMINI_API_KEY` / `OPENAI_API_KEY` → `/api/intake` returns `503` and the UI falls back cleanly to the manual form.
- No `UPSTASH_REDIS_REST_*` → `limits.ts` uses an in-memory fixed-window limiter and spend ledger.
- No `SUPABASE_*` → `store.ts` persists to `os.tmpdir()/overspend-dev-store.json` and flags responses with `storage: "local-dev"`.
- No `RESEND_API_KEY` → `resend.ts` returns `{ sent: false, status: "not_configured" }` while still returning the shareable `/report/[id]` link.

## 6. Framework & performance choices

- **Next.js 16 `cacheComponents: true` & `partialPrefetching: true`:** `/` , `/audit`, and `/models` prerender statically; `/report/[id]` uses Partial Prerendering with `<Suspense>` around the async DB read; no `runtime` segment exports are used.
- **Self-hosted fonts & zero heavy chart libraries:** variable `.woff2` fonts in `src/fonts/` (no Google Fonts network dependency during build); waterfall chart uses pure HTML/CSS bars; OG card uses Satori's built-in sans font (`next/og`) because Satori does not parse `.woff2`.
