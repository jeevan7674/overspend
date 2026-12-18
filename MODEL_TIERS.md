# Model quality tiers

The engine only recommends a cheaper model if it is in a tier that meets the user's quality need for that task type:

| User's quality need | Tiers it accepts |
| --- | --- |
| Must stay frontier | 1 |
| Good enough is fine | 1 or 2 |
| Cheapest that works | 1, 2 or 3 |

**Tier 1 = frontier**, **tier 2 = strong**, **tier 3 = adequate for the task**. A dash means **not rated** for that task type, and the engine will never recommend that model for it. The data lives in `src/lib/data/tiers.ts`; a test fails CI if a priced model has no tier row.

Placements checked on 2026-12-18.

## The tiers

| Model | Chat | Classification / extraction | Summarisation | Code | RAG / Q&A | Agentic |
| --- | :-: | :-: | :-: | :-: | :-: | :-: |
| GPT-6.3 Astra | 1 | 1 | 1 | 1 | 1 | 1 |
| GPT-6.2 Sol | 2 | 1 | 2 | 2 | 2 | 2 |
| GPT-6.1 Terra | 2 | 1 | 2 | 2 | 2 | 2 |
| GPT-6 Luna | 3 | 2 | 3 | 3 | 3 | 3 |
| GPT-5.4 | 2 | 1 | 2 | 2 | 2 | 3 |
| GPT-4.1 | 3 | 2 | 3 | 3 | 3 | – |
| GPT-4o | 3 | 2 | 3 | 3 | 3 | – |
| GPT-4o mini | 3 | 3 | 3 | – | 3 | – |
| Claude Fable 5.2 | 1 | 1 | 1 | 1 | 1 | 1 |
| Claude Opus 5.5 | 1 | 1 | 1 | 1 | 1 | 1 |
| Claude Sonnet 5.5 | 2 | 1 | 2 | 1 | 2 | 1 |
| Claude Haiku 5.5 | 3 | 2 | 3 | 3 | 3 | 3 |
| Claude Sonnet 4.5 | 2 | 1 | 2 | 2 | 2 | 3 |
| Claude Haiku 4.5 | 3 | 2 | 3 | 3 | 3 | – |
| Gemini 4 Carbon | 1 | 1 | 1 | 1 | 1 | 1 |
| Gemini 4 Neon | 1 | 1 | 1 | 2 | 1 | 2 |
| Gemini 3.8 Flash | 1 | 1 | 1 | 2 | 1 | 2 |
| Gemini 3.1 Flash-Lite | 3 | 2 | 3 | – | 3 | – |
| Mistral Large 4 | 3 | 2 | 3 | 3 | 3 | 3 |
| Mistral Small 4 | 3 | 3 | 3 | – | 3 | – |
| Ministral 3 (3B) | – | 3 | 3 | – | – | – |
| DeepSeek V4 Pro | 2 | 1 | 2 | 2 | 2 | 3 |
| DeepSeek V4.1 Flash | 3 | 2 | 3 | 3 | 3 | 3 |
| gpt-oss-120b (Groq) | 3 | 2 | 3 | 3 | 3 | – |
| gpt-oss-20b (Groq) | – | 3 | 3 | – | – | – |

## Sources

1. **Arena Text leaderboard**: https://arena.ai/leaderboard/text. Board of 17 Dec 2026, about 9.5M human-preference votes across 431 models. Top 15 scores relevant here: GPT-6.3 Astra 1,550 (#1), Gemini 4 Carbon 1,527 (#2), Gemini 4 Neon 1,514 (#4), Claude Fable 5.2 1,507 (#6), Claude Opus 5.5 1,504 (#8), Gemini 3.8 Flash 1,496 (#14). Also on the page: DeepSeek V4 Pro 1,458 and DeepSeek V4 Flash 1,436.
2. **Arena Agent leaderboard** (top 10, shown on https://arena.ai/leaderboard, checked 2026-12-18): Claude Opus 5.5 #1, Gemini 4 Carbon #2, Claude Sonnet 5.5 #3, GPT-6 Astra #4, GPT-6.1 Sol #6, GPT-6.1 Terra #7. An earlier snapshot of the same board had Claude Fable 5.2 (Max) at #1.
3. **Arena WebDev (code) rankings** (https://arena.ai/leaderboard): Claude Fable 5.2 #1, Claude Sonnet 5.5 #3, GPT-6.1 Sol #4, DeepSeek-V4.1-Flash #17.
4. **Artificial Analysis**, https://artificialanalysis.ai/articles/artificial-analysis-intelligence-index-v5: Gemini 4 Carbon #1 on Intelligence Index v5 and second only to Claude Opus 5.5 on the Coding Agent Index (28 Oct 2026); GPT-6.2 Astra and GPT-6.2 Sol take #2 on the Intelligence Index and most of the cost-per-task Pareto frontier (17 Nov 2026).
5. **Provider documentation**, for what each model is built for:
   - Anthropic, https://platform.claude.com/docs/en/about-claude/pricing: Haiku 5.5 "for high-volume, latency-sensitive tasks such as classification, extraction, and routing"; Sonnet 5.5 "the best combination of speed and intelligence".
   - Google, https://aistudio.google.com/docs/pricing: Gemini 3.8 Flash "engineered for long-horizon software engineering, autonomous agents"; Gemini 3.1 Flash-Lite "optimized for high-volume agentic tasks, translation, and simple data processing".

## How the placements were made, by task type

**Chat, summarisation, RAG/Q&A** use Arena Text, because it measures exactly this: which answer people prefer in everyday conversations. Rule: **tier 1 = in the top 15** (score ≥ 1,496, within about 55 points of #1). That puts **Gemini 3.8 Flash in tier 1**. It's the most consequential placement in the table, because at $0.75 / $3.75 it costs a fraction of other tier-1 models. It's what the data says, but see judgement note 2. Tier 2 = scored within ~100 points of #1 (DeepSeek V4 Pro at 1,458), plus the mid-size models from frontier families (see judgement note 1). Tier 3 = everything else rated.

**Code** uses Arena WebDev and the Artificial Analysis Coding Agent Index. Tier 1 = Fable 5.2 (#1 WebDev), Opus 5.5 (#1 on AA's coding index, behind only Carbon overall), Gemini 4 Carbon (#2 on AA coding), GPT-6.3 Astra (#1 Text) and **Claude Sonnet 5.5 (#3 WebDev)**, the one mid-priced model with a frontier code ranking. GPT-6.1 Sol at #4 WebDev puts the Sol line in tier 2. DeepSeek V4.1 Flash at #17 WebDev is tier 3.

**Agentic** uses the Arena Agent leaderboard. Tier 1 = the top 5 plus Fable 5.2 (which held #1 on an earlier board): Opus 5.5, Carbon, Sonnet 5.5, Astra. Sol and Terra (#6 and #7) are tier 2. Models not on the board are tier 3 if their provider positions them for agents (Gemini 3.8 Flash is tier 2 on Google's description), or not rated.

**Classification / extraction** has no public leaderboard. These tasks are short, structured and easy to check, so quality saturates early: a mid-tier model does as well as a frontier one. Tier 1 = every model that is tier 1 or 2 elsewhere. Tier 2 = the small models their providers position for this work (Haiku 5.5, Flash-Lite, GPT-6 Luna, DeepSeek Flash, Mistral Large 4, gpt-oss-120b). Tier 3 = the smallest models (Ministral 3B, Mistral Small 4, gpt-oss-20b, GPT-4o mini).

## Where judgement was used

1. **Mid-size models not shown with a score on Arena Text** (GPT-6.2 Sol, GPT-6.1 Terra, Claude Sonnet 5.5) are tier 2 for chat, based on their Agent and WebDev rankings and Artificial Analysis. They are not tier 1 there, because there is no chat score to prove it.
2. **Gemini 3.8 Flash as tier 1 for chat** follows the rule, but an Arena score measures preference on short conversations, not reliability on a company's specific prompts. The results page should suggest a quick side-by-side test before switching. Its price also doubles on 1 Jan 2027 (see PRICING_SOURCES.md), which can change the recommendation.
3. **Older models** (GPT-5.4, GPT-4.1, GPT-4o, Claude Sonnet 4.5 and Haiku 4.5) are mainly here so users can enter their current setup. They no longer appear in the top ranks, so they are placed one tier below their newer replacements, and not rated for agentic work where they aren't ranked.
4. **Open-weight on Groq**: gpt-oss-120b isn't in the visible Arena ranks, so it is tier 3 for general tasks and tier 2 for classification, where size matters less. gpt-oss-20b is rated only for classification and summarisation.
5. **Not rated means not recommended.** Small models with no evidence for code or agentic work (Ministral 3B, Mistral Small 4, Flash-Lite, GPT-4o mini) are left out of those columns, so the engine can't suggest them there.
6. **Tokenizer differences** (Claude 4.7+ produces about 30% more tokens for the same text) affect cost, not quality, so they aren't reflected here. See PRICING_SOURCES.md.
