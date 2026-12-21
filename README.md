# Overspend

Overspend is a free web app that tells engineering teams how much they're overspending on LLM APIs. Describe your workload in plain English (or load a sample bill / fill in the form), and get a line-by-line breakdown of cheaper models, prompt caching, batch pricing, routing, an interactive lever waterfall chart, the top 3 models meeting your quality bar, upcoming Jan 1, 2027 price alerts, and a PII-free shareable report with a dynamic Open Graph image.

Built for teams that picked one model at launch and never revisited it. Overspend is a lead-generation tool for Meterline, a fictional company created for the Credex Round 1 assignment.

## Quick start

Requirements: Node.js 22+ and npm.

```bash
npm install
cp .env.example .env.local   # fill in optional service keys
npm run dev                  # http://localhost:3000
```

| Script              | What it does                         |
| ------------------- | ------------------------------------ |
| `npm run dev`       | Start the dev server                 |
| `npm run lint`      | ESLint                               |
| `npm run typecheck` | Generate Next.js route types + `tsc` |
| `npm test`          | Run the Vitest suite once (35 tests) |
| `npm run build`     | Production build                     |

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Audited-bill landing page computed by the real cost engine at build time + Jan 1, 2027 price-change alert |
| `/audit` | Plain-English LLM intake (review before calculate), sample bill presets, interactive lever toggles, 2027 pricing & Claude tokenizer options, waterfall chart, top-3 models, CFO memo copy / print PDF, segmented lead capture |
| `/models` | Searchable, sortable explorer of all 25 models, official prices, caching/batch availability, and task quality tiers |
| `/report/[id]` | Shareable public report with email and company name stripped |
| `/report/[id]/opengraph-image` | Dynamic 1200×630 Open Graph preview showing the annual savings figure |
| `POST /api/intake` | Plain-English → validated JSON extraction (rate-limited, `$5/day` cap, never logs user text) |
| `POST /api/reports` | Saves a PII-free public report and returns `/report/[id]` |
| `POST /api/leads` | Saves report + private lead record and emails the report link via Resend |

## Environment variables

See [`.env.example`](.env.example). No secrets are committed to this repository.

| Variable | Required in prod? | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical origin used in share links and emailed URLs |
| `GEMINI_API_KEY` (or `OPENAI_API_KEY`) | Yes (for plain-English intake) | Cheap fast model for intake (`gemini-3.1-flash-lite` or `gpt-6-luna`); falls back to manual form if unset |
| `INTAKE_PROVIDER` / `INTAKE_MODEL` | No | Optional override for intake provider/model |
| `DAILY_LLM_BUDGET_USD` | No (defaults to `5`) | Hard daily cap in USD (clamped `<= 5`) |
| `SUPABASE_URL` & `SUPABASE_SERVICE_ROLE_KEY` | Yes | PostgreSQL persistence (`supabase/schema.sql`); falls back to temp-file `local-dev` storage locally |
| `RESEND_API_KEY` & `EMAIL_FROM` | Yes | Transactional email sending the saved report link |
| `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN` | Yes | Distributed per-IP rate limiting and daily `$5` budget ledger |
| `IP_HASH_SALT` | Yes | Salt for one-way SHA-256 hashing of visitor IPs |

Run [`supabase/schema.sql`](supabase/schema.sql) once in your Supabase SQL Editor before deploying.

## Decisions (five trade-offs and why)

1. **Zero AI inside the cost engine.** LLMs hallucinate arithmetic and destroy trust. AI is isolated to `/api/intake` to turn plain English into editable draft JSON, while every price, chart, and recommendation comes from deterministic TypeScript.
2. **Pick downgrade targets after caching & batch, not by list price.** A lower list-price model with no caching often costs more than a slightly higher list-price model with 90% cache hits; a unit test enforces this.
3. **Pure CSS waterfall chart & self-hosted fonts over heavy libraries.** Keeps the bundle lean, works without JS, avoids offline build failures, and holds mobile Lighthouse at `92–98` Performance and `100` Accessibility / Best Practices locally.
4. **Pre-flight `$0.005` budget reservation in integer micro-dollars.** Reserving worst-case cost *before* calling Gemini/OpenAI and reconciling afterward stops concurrent requests from exceeding the `$5/day` cap.
5. **Opt-in Claude 4.7+ tokenizer (`+30%`) and 2027 pricing toggles rather than silently changing baseline math.** Keeps default numbers strictly tied to official per-token list prices checked on `2026-12-17`, while letting engineers stress-test real-world bills immediately.

## Deliverables

**Engineering:** [`ARCHITECTURE.md`](ARCHITECTURE.md) · [`BUILD_LOG.md`](BUILD_LOG.md) · [`RETRO.md`](RETRO.md) · [`TESTS.md`](TESTS.md) · [`PRICING_SOURCES.md`](PRICING_SOURCES.md) · [`MODEL_TIERS.md`](MODEL_TIERS.md) · [`PROMPTS.md`](PROMPTS.md) · [`.github/workflows/ci.yml`](.github/workflows/ci.yml)

**Business:** [`GTM.md`](GTM.md) · [`UNIT_ECONOMICS.md`](UNIT_ECONOMICS.md) · [`LANDING_COPY.md`](LANDING_COPY.md) · [`METRICS.md`](METRICS.md) · [`CUSTOMER_CONVERSATIONS.md`](CUSTOMER_CONVERSATIONS.md) *(update with real completed interviews before submission)*

## Project layout

```text
src/
  app/                 App Router pages (/, /audit, /models, /report/[id]), API routes, dynamic OG image
  components/          AuditedBill, PlainEnglishIntake, AssumptionsBar, Calculator, LeverChart, Results, ReportActions, LeadCapture, ModelsExplorer
  lib/engine/          Deterministic cost engine (no AI), lever options, 500-workload invariant tests
  lib/data/            Official model pricing, sourced quality tiers, presets, 2027 pricing & tokenizer alerts
  lib/schema/          Zod schemas shared by the form, LLM intake, and lead capture
  lib/intake/          System prompt and Gemini/OpenAI REST provider
  lib/security/        Per-IP rate limiter, IP hashing, and $5/day LLM budget ledger
  lib/db/              Supabase REST repository (with local-dev fallback) & PII stripping
  lib/email/           Resend REST email helper
supabase/              PostgreSQL schema with RLS enabled
.github/workflows/     CI: lint, type-check, test, build on every push to main
```

## Live URL

_Pending Vercel deployment — add your live URL and deployed mobile Lighthouse scores here before submitting._
