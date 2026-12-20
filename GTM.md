# Go-to-Market Plan — Overspend (for Meterline)

Overspend is Meterline's free, top-of-funnel wedge: an honest LLM API cost audit that turns "I think we're overpaying for AI" into a shareable, line-by-line bill breakdown — and qualifies high-spend teams for Meterline's 20% committed-capacity discount.

## 1. Ideal Customer Profile (ICP)

**Primary buyer (leads > $1,000/month saving):**
- Seed to Series B startups and SaaS teams spending **$3,000–$50,000+/month** on LLM APIs (OpenAI, Anthropic, Google, Mistral, DeepSeek, or hosted open-weight models).
- Usually picked a flagship model at launch (`GPT-4o`, `Claude Sonnet 4.5`, `Claude Opus`, etc.) and never re-benchmarked it across newer mid-tier/budget models, prompt caching, or batch APIs.
- Decision makers: **CTO, VP Engineering, Staff/Lead Engineer, or Technical Founder** — the person who feels both latency/quality risk and the monthly AWS/API invoice.

**Secondary user (word-of-mouth amplifiers):**
- Indie builders and small teams spending $50–$1,000/month. They rarely buy committed capacity today, but they share clean reports in Slack/X/HN and grow into buyers later.
- Teams under $50/month savings get an honest "your setup is already efficient" result and a **price-drop alert** signup instead of a fake sales pitch.

## 2. Positioning & trust wedge

Most "AI cost calculators" feel like lead-gen traps because they hide their assumptions and force an email gate before showing numbers. Overspend flips that:

1. **No email wall before value.** You get the full line-by-line audit, chart, and top-3 options first.
2. **Deterministic maths, linked prices.** No AI runs inside the calculation; every price links to its official provider page (`PRICING_SOURCES.md`) and every tier links to a benchmark or documented judgement (`MODEL_TIERS.md`).
3. **Radical honesty below $50/mo.** Saying "we won't invent savings that aren't there" builds credibility with skeptical engineers.
4. **Zero-friction internal sharing.** The PII-free `/report/[id]` link + dynamic Open Graph image lets an engineer drop the savings figure into Slack or send it to their CFO in one click.

## 3. Distribution channels (ranked by expected ROI in Week 1–8)

| Channel | Why engineers are there | Tactical play | Loop / CTA |
| --- | --- | --- | --- |
| **Shareable report loop (organic)** | Engineers justify infra changes to founders, PMs, and CFOs via Slack/Linear/Notion. | Every `/report/[id]` renders a clean OG card (`Save $X/year`) and links back to "Run your own audit". | 1 audit → CFO/teammate clicks → 0.25–0.40 new audits per share. |
| **LinkedIn (tested in Week 1)** | Founders & eng leads actively read/comment on concrete cost teardown posts. | Short build-in-public posts showing real bill teardowns (anonymised) + direct outreach asking for 15-min calls. | Post → comments + DMs → `[fill in live Week-1 reply count in METRICS.md]`. |
| **Hacker News / Reddit (`r/LocalLLaMA`, `r/OpenAI`, `r/SaaS`)** | Skeptical technical audience that rewards transparent benchmarks and open pricing tables. | "Show HN: Overspend — deterministic LLM API bill audit with sourced prices" + direct link to `PRICING_SOURCES.md` and `MODEL_TIERS.md`. | Launch spike + backlinks to pricing/tier pages. |
| **Programmatic SEO & price-change content** | High-intent searches when a model launches or drops price ("GPT-4o vs Gemini 3.8 Flash cost", "prompt caching calculator"). | Static pages generated from `models.ts` and `tiers.ts` whenever prices update (e.g. **Gemini 3.8 Flash price doubling on 2027-01-01**). | Organic search → `/audit` pre-filled with that model comparison. |
| **Price-drop alerts (retention email)** | Teams who are already efficient today ignore generic newsletters but open "Model X just got 50% cheaper". | Triggered automatically when `PRICING_SOURCES.md` diffs exceed a threshold (e.g., ≥20% price drop or new tier-1 model). | Re-activates `<$50/mo` cohort when their savings cross $1,000/mo. |

## 4. Conversion funnel (Product → Meterline pipeline)

1. **Visitor lands on `/`** → sees the live audited-bill example → clicks **Audit my LLM bill**.
2. **Completes audit on `/audit`** via plain-English intake (with review-before-calculate) or manual form.
3. **Sees value immediately:** headline annual savings, lever waterfall chart, top-3 models per line, and source dates.
4. **Segmented post-results capture:**
   - **Saving > $1,000/mo:** `meterline_cta` — "Lock in $X/year with Meterline" (routes straight to sales/founder intro).
   - **Saving $50–$1,000/mo:** `report_link` — "Email me this report" (nurture + shareable link).
   - **Saving < $50/mo:** `price_drop_alert` — "Tell me when prices drop" (honest retention list).
5. **Internal sharing:** public `/report/[id]` URL strips email & company name, creating a low-friction path from IC engineer → budget owner.

## 5. First 90 days

- **Days 1–14 (Launch & validate):** Ship live app, run 3 real customer conversations (`CUSTOMER_CONVERSATIONS.md`), post LinkedIn teardown, launch Show HN, monitor daily LLM intake spend (capped at `$5/day`).
- **Days 15–45 (Price-change wedge):** Publish the Jan 1, 2027 Gemini Flash price-change audit update; add CSV/usage-export import (OpenAI & Anthropic billing CSVs) if customer calls validate demand; ship automated weekly pricing checks via CI.
- **Days 46–90 (Partner & outbound loop):** Reach out to top dev-tools newsletters, cloud FinOps consultants, and YC/seed founders with a co-branded "LLM bill audit week". Convert qualified `meterline_cta` leads into 30-day pilot commitments.
