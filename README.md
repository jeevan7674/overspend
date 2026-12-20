# Overspend

Overspend is a free web app that tells engineering teams how much they're overspending on LLM APIs. Describe your workload in plain English or fill in the form, and get a line-by-line breakdown of cheaper models, prompt caching, batch pricing, routing, a savings waterfall chart, and the top 3 models that meet your quality bar. Every price is linked to its official source.

Built for teams that picked one model at launch and never revisited it. Overspend is a lead-generation tool for Meterline, a fictional company created for the Credex Round 1 assignment.

> 🚧 Work in progress (Day 5 of 6). Live deployment URL, real `CUSTOMER_CONVERSATIONS.md` notes, `ARCHITECTURE.md`, `RETRO.md`, and `TESTS.md` are remaining before final submission.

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
| `npm test`          | Run the Vitest suite once            |
| `npm run build`     | Production build                     |

## Routes

| Route | Purpose |
| --- | --- |
| `/` | Audited-bill landing page computed by the real cost engine at build time |
| `/audit` | Plain-English LLM intake (review before calculate), multi-line calculator, waterfall chart, top-3 model options, segmented lead capture |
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

## Key docs

- Pricing sources: [`PRICING_SOURCES.md`](PRICING_SOURCES.md)
- Quality tiers: [`MODEL_TIERS.md`](MODEL_TIERS.md)
- Intake prompt & caps: [`PROMPTS.md`](PROMPTS.md)
- Landing copy: [`LANDING_COPY.md`](LANDING_COPY.md)
- Go-to-market: [`GTM.md`](GTM.md)
- Unit economics: [`UNIT_ECONOMICS.md`](UNIT_ECONOMICS.md)
- Metrics: [`METRICS.md`](METRICS.md)
- Customer conversations: [`CUSTOMER_CONVERSATIONS.md`](CUSTOMER_CONVERSATIONS.md) *(template pending real calls)*
- Build log: [`BUILD_LOG.md`](BUILD_LOG.md)

## Project layout

```text
src/
  app/                 App Router pages, API routes, dynamic OG image
  components/          AuditedBill, PlainEnglishIntake, Calculator, LeverChart, Results, LeadCapture
  lib/engine/          Deterministic cost engine (no AI), with tests
  lib/data/            Official model pricing & sourced quality tiers
  lib/schema/          Zod schemas shared by the form, LLM intake, and lead capture
  lib/intake/          System prompt and Gemini/OpenAI REST provider
  lib/security/        Per-IP rate limiter, IP hashing, and $5/day LLM budget ledger
  lib/db/              Supabase REST repository (with local-dev fallback) & PII stripping
  lib/email/           Resend REST email helper
supabase/              PostgreSQL schema with RLS enabled
.github/workflows/     CI: lint, type-check, test, build on every push to main
```

## Live URL

_Pending Vercel deployment with production env vars._

## Decisions

_Five trade-offs and why — to be finalised in Day 6 (`ARCHITECTURE.md` / `RETRO.md`)._
