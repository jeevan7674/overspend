# Build Log

## Day 1 — 2026-12-16
**Hours worked:** [fill in]
**Shipped today:** Read the brief and picked the name Overspend. Scaffolded Next.js (App Router) + TypeScript + Tailwind. Set up Vitest and a GitHub Actions CI workflow (lint, type-check, test, build). Added the engine's domain types, a Zod schema for workload lines, and the first cost-engine function (`monthlyListCost`), with 6 tests. Replaced Google Fonts with a system font stack so the build has no network dependency. Sent out requests for customer conversations.
**Learned:** [fill in — e.g. what you learned about the brief, Next.js 16, or Vitest setup]
**Stuck on:** [fill in — e.g. vitest needed @types/node 22+, so I bumped it from 20]
**Tomorrow:** Collect official prices for 6 providers into PRICING_SOURCES.md, draft MODEL_TIERS.md, and build the caching, batch and downgrade levers in the cost engine, with tests that prove no double-counting.
