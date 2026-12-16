# Build Log

## Day 1 — 2026-12-16
**Hours worked:** 2
**Shipped today:** Read the brief and picked the name Overspend. Scaffolded Next.js (App Router) + TypeScript + Tailwind. Set up Vitest and a GitHub Actions CI workflow (lint, type-check, test, build). Added the engine's domain types, a Zod schema for workload lines, and the first cost-engine function (`monthlyListCost`), with 6 tests. Replaced Google Fonts with a system font stack so the build has no network dependency. Drafted outreach messages for the three customer conversations.
**Learned:** The brief scores the business files (25 pts) higher than any single engineering area, so the customer conversations need to start on Day 1, not Day 5. Next.js 16 generates `LayoutProps` route types, so type-checking needs `next typegen` before `tsc --noEmit`. Keeping the cost engine as pure functions with no framework code makes it easy to test.
**Stuck on:** Dependency conflicts: Vitest 5 needs @types/node 22+ (bumped from 20), and eslint-config-next's plugins don't support ESLint 10 yet, so I pinned ESLint 9. The build also failed without network access because of Google Fonts, so I switched to a system font stack. Fixed CRLF warnings on Windows with a `.gitattributes` file.
**Tomorrow:** Collect official prices for 6 providers into PRICING_SOURCES.md, draft MODEL_TIERS.md, and build the caching, batch and downgrade levers in the cost engine, with tests that prove no double-counting.
