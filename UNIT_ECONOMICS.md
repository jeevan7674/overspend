# Unit Economics — Overspend & Meterline

All cost numbers below are anchored to the actual models and guardrails in this codebase (`src/lib/data/models.ts`, `src/lib/intake/prompt.ts`, and `src/lib/security/limits.ts`). Conversion rates and Meterline gross margins are **labelled planning assumptions** to be replaced with live funnel data once deployed.

## 1. Cost to serve one Overspend audit

| Cost item | Basis | Cost per audit |
| --- | --- | --- |
| **Plain-English LLM intake** (`gemini-3.1-flash-lite`) | ~1,500 input tokens ($0.25/1M) + ~600 output tokens ($1.50/1M) | **$0.00128** (avg) / **$0.00218** (max 1,200 out) |
| **Alternative intake** (`gpt-6-luna`) | ~1,500 input ($0.10/1M) + ~600 output ($0.50/1M) | **$0.00045** (avg) / **$0.00075** (max 1,200 out) |
| **Cost engine & results** | Pure deterministic TypeScript running in browser | **$0.00000** |
| **Report persistence** (Supabase Postgres free/Pro tier) | ~1 KB JSONB row per report | **~$0.00001** |
| **Transactional email** (Resend, $20/mo per 50k emails after free tier) | 1 email per opted-in lead | **~$0.00040** |
| **Rate limit & cap ledger** (Upstash Redis free/pay-as-you-go) | 3–5 small commands per request | **~$0.00001** |
| **Total marginal cost (with intake + email)** | Conservative Gemini Flash-Lite case | **~$0.0017 / audit** (< 0.2 cents) |

**Hard worst-case exposure (anti-abuse cap):**
- `DAILY_LLM_BUDGET_USD = $5.00/day` hard ceiling (reserves `$0.005`/call before hitting any LLM provider).
- Maximum possible monthly LLM bill under sustained attack: **$150/month** (`30 × $5.00`).
- Even with **zero** abuse controls beyond the cap, 100% of a day's budget buys ~2,200+ Gemini Flash-Lite intake calls (~66,000/month).

## 2. Revenue model (assumed Meterline economics)

Meterline sells committed LLM API capacity at a **20% discount off list price** (`COMMITTED_CAPACITY_DISCOUNT = 0.20`).

Illustrative **middle-of-the-road qualified customer** (the `monthlySaving > $1,000` lead tier):
- Current monthly LLM spend: **$12,000/mo**
- Spend after model downgrade / routing / caching / batch (before Meterline): **$5,000/mo**
- Customer spend through Meterline (20% committed discount off $5,000): **$4,000/mo** (`$48,000/yr` contract value)
- Assumed Meterline wholesale/routing spread *(planning assumption)*: **10–15% of billed revenue** = **$400–$600/mo** gross margin (**$4,800–$7,200/yr**)
- Assumed average retention: **18 months** → Gross-margin LTV ≈ **$7,200–$10,800** (using midpoint **$500/mo × 18 = $9,000**).

## 3. Funnel math & CAC estimate (base case, planning assumptions)

Starting from **1,000 organic/content visitors** to `/`:

| Stage | Assumed conversion | Volume |
| --- | --- | --- |
| Landing page → starts `/audit` | 35% | 350 |
| Starts audit → completes valid workload | 55% | 193 |
| Completes audit → submits email (`report_link` / `meterline_cta` / `price_drop_alert`) | 22% | 42 leads |
| Opted-in leads → qualifies for `monthlySaving > $1,000` | 20% | 8.4 SQLs |
| SQL → closes as Meterline customer (sales-assisted) | 12% | **~1.0 customer** |

**Effective CAC per closed customer (excluding founder time):**
- Marginal infra + LLM + email cost for 1,000 visitors (~250 intake calls + 42 emails): **~$0.50**
- Fixed SaaS baseline (Vercel Hobby/Pro $20 + Supabase $25 + Resend $20 + domain $1 ≈ $66/mo; at 1 customer/mo): **$66**
- If **paid acquisition** is layered later at **$1.50 CPC** ($1,500 per 1,000 visitors): **Paid CAC ≈ $1,566**
- **Gross-margin payback (paid case):** `$1,566 / $500/mo ≈ 3.1 months`
- **LTV : CAC (paid case):** `$9,000 / $1,566 ≈ 5.7 : 1`

## 4. Sensitivity table (1,000 paid visitors @ $1.50 CPC)

| Scenario | SQL rate | Close rate | Customers / 1k visits | Blended CAC | Payback (mo) | LTV:CAC |
| --- | --- | --- | --- | --- | --- | --- |
| **Downside** | 10% | 8% | 0.34 | $4,606 | 9.2 mo | 2.0 : 1 |
| **Base** | 20% | 12% | 1.01 | $1,550 | 3.1 mo | 5.8 : 1 |
| **Upside** | 30% | 15% | 1.89 | $829 | 1.7 mo | 10.9 : 1 |

*Key insight:* Because the marginal cost of an audit is **under $0.002**, Overspend works even on pure low-volume organic traffic. The variable that swings LTV:CAC the most isn't LLM spend — it's the **share of auditors spending >$1,000/month** (driven by targeting Series A/B engineering leads rather than hobbyists).

## 5. Break-even check

- At **$66/mo** fixed infra + **$150/mo** absolute worst-case LLM cap = **$216/mo** total max operating cost.
- Even **1 closed customer every 2 years** at $500/mo gross margin covers Overspend's maximum possible infra + LLM bill.
