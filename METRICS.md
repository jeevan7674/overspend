# Metrics — Overspend

## 1. North Star metric

**Qualified Monthly Savings Identified (QMSI):** total monthly USD in *verified, post-audit* savings found for teams whose monthly saving exceeds **$1,000/month** and who left an email (`kind = 'meterline_cta'`).

Why this metric:
- Traffic or raw emails reward clickbait (e.g., hobbyists running fake $1M numbers).
- QMSI connects product value (honest, sizable savings found) directly to Meterline's revenue pipeline (teams big enough to buy committed capacity).

## 2. Funnel & guardrail metrics

| Stage | Metric | Definition | Target (first 30 days post-launch) |
| --- | --- | --- | --- |
| **Acquisition** | Unique visitors to `/` & `/audit` | Distinct visitors per week by referrer (`organic`, `linkedin`, `hn_reddit`, `shared_report`) | 500–1,500 visitors |
| **Activation** | Audit start rate | `%` of `/` visitors who navigate to `/audit` | ≥ 35% |
| **Activation** | Audit completion rate | `%` of `/audit` sessions producing a valid non-zero calculation | ≥ 55% |
| **Intake health** | Plain-English success rate | `POST /api/intake` `200 OK` ÷ total attempts (excluding `429` cap tests) | ≥ 90% |
| **Intake trust** | Review-edit rate | `%` of extracted lines where the user edits at least one `Guessed` field before applying | 30–70% *(too low = blind trust; too high = bad prompt)* |
| **Virality** | Share link creation rate | Completed audits creating a `/report/[id]` link (via email OR email-free share button) | ≥ 18% |
| **Virality** | Viral factor (K) | `(shares per audit) × (new audits per shared report click)` | ≥ 0.15 |
| **Conversion** | Email capture rate (segmented) | Separate rates for `meterline_cta` (>$1k/mo), `report_link` ($50–$1k/mo), `price_drop_alert` (<$50/mo) | ≥ 20% overall; ≥ 25% on `meterline_cta` |
| **Cost guardrail** | Daily LLM spend | Upstash `llm_spend_micros:YYYY-MM-DD` ÷ 1,000,000 | **≤ $5.00/day** (hard cap) |
| **Perf / A11y** | Mobile Lighthouse | `/` and `/audit` mobile scores | Perf ≥ 85, A11y ≥ 90, BP ≥ 90 |

## 3. Privacy-safe event instrumentation

Track aggregate funnel events without storing raw prompt text, emails, or IPs in analytics:
- `landing_cta_click` (none)
- `intake_submitted` (`char_bucket`: `<200`, `200-600`, `600+`)
- `intake_result` (`status`: `ok` | `rate_limited` | `daily_cap` | `provider_error` | `invalid_output`)
- `intake_applied` (`line_count`, `guessed_field_count`, `edited_field_count`)
- `audit_completed` (`line_count`, `saving_bucket`: `<50` | `50-1000` | `>1000`)
- `report_shared` (`with_email`: boolean)
- `lead_captured` (`kind`: `meterline_cta` | `report_link` | `price_drop_alert`)

Supabase (`reports`, `leads`) already captures the core conversion counts server-side without third-party cookies.

## 4. Week-1 signals log

| Channel / experiment | Date | Reach / sent | Replies / clicks | Learnings |
| --- | --- | --- | --- | --- |
| Customer call outreach (DMs / email) | 2026-12-16 | `[fill in]` | `[fill in]` | `[fill in]` |
| LinkedIn post (LLM spend teardown + ask for calls) | 2026-12-16 | `[fill in]` | `[fill in]` | `[fill in]` |
| Local Lighthouse — `/` (mobile) | 2026-12-17 | — | Perf 92 / A11y 100 / BP 100 | Passed all brief thresholds |
| Local Lighthouse — `/audit` (mobile) | 2026-12-18 | — | Perf 98 / A11y 100 / BP 100 | Re-check after Day 4 additions |
| Deployed Lighthouse — `/` and `/audit` | `[fill in]` | — | `[fill in]` | Run once deployed to Vercel |
