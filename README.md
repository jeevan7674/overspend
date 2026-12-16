# Overspend

Overspend is a free web app that tells engineering teams how much they're overspending on LLM APIs. Describe your workload, in a form or in plain English, and get a line-by-line breakdown of cheaper models, prompt caching, batch pricing and routing. Every price is linked to its official source.

Built for teams that picked one model at launch and never revisited it. Overspend is a lead-generation tool for Meterline, a fictional company created for the Credex Round 1 assignment.

> 🚧 Work in progress (Day 1 of 6). Screenshots, demo video, live URL and the Decisions section will be added as features land.

## Quick start

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev        # http://localhost:3000
```

| Script              | What it does                          |
| ------------------- | ------------------------------------- |
| `npm run dev`       | Start the dev server                  |
| `npm run lint`      | ESLint                                |
| `npm run typecheck` | Generate Next.js route types + `tsc`  |
| `npm test`          | Run the Vitest suite once             |
| `npm run build`     | Production build                      |

Environment variables: none yet. They will be listed here, with a `.env.example`, once the database, email and LLM intake are added.

## Project layout

```
src/
  app/                 Next.js App Router pages
  lib/engine/          Deterministic cost engine (no AI), with tests
  lib/schema/          Zod schemas shared by the form and the LLM intake
.github/workflows/     CI: lint, type-check, test, build on every push to main
```

## Live URL

_Coming soon._

## Decisions

_Five trade-offs and why. To be written as they're made._
