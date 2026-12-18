import type { TaskType, Tier, TierTable } from "@/lib/engine/types";

/**
 * Quality tier per model per task type: 1 = frontier, 2 = strong, 3 = adequate.
 * A task left out means "not rated for this task": the engine never recommends
 * the model for it. Every placement, its source, and where judgement was used
 * are written up in MODEL_TIERS.md. Change both together.
 */
export const TIERS_CHECKED_ON = "2026-12-18";

type Row = [
  chat: Tier | null,
  classification: Tier | null,
  summarisation: Tier | null,
  code: Tier | null,
  rag: Tier | null,
  agentic: Tier | null,
];

const ORDER: TaskType[] = [
  "chat",
  "classification_extraction",
  "summarisation",
  "code_generation",
  "rag_qa",
  "agentic",
];

//                         chat cls  sum  code rag  agent
const ROWS: Record<string, Row> = {
  "gpt-6.3-astra":         [1,   1,   1,   1,   1,   1],
  "gpt-6.2-sol":           [2,   1,   2,   2,   2,   2],
  "gpt-6.1-terra":         [2,   1,   2,   2,   2,   2],
  "gpt-6-luna":            [3,   2,   3,   3,   3,   3],
  "gpt-5.4":               [2,   1,   2,   2,   2,   3],
  "gpt-4.1":               [3,   2,   3,   3,   3,   null],
  "gpt-4o":                [3,   2,   3,   3,   3,   null],
  "gpt-4o-mini":           [3,   3,   3,   null, 3,  null],

  "claude-fable-5.2":      [1,   1,   1,   1,   1,   1],
  "claude-opus-5.5":       [1,   1,   1,   1,   1,   1],
  "claude-sonnet-5.5":     [2,   1,   2,   1,   2,   1],
  "claude-haiku-5.5":      [3,   2,   3,   3,   3,   3],
  "claude-sonnet-4.5":     [2,   1,   2,   2,   2,   3],
  "claude-haiku-4.5":      [3,   2,   3,   3,   3,   null],

  "gemini-4-carbon":       [1,   1,   1,   1,   1,   1],
  "gemini-4-neon":         [1,   1,   1,   2,   1,   2],
  "gemini-3.8-flash":      [1,   1,   1,   2,   1,   2],
  "gemini-3.1-flash-lite": [3,   2,   3,   null, 3,  null],

  "mistral-large-4":       [3,   2,   3,   3,   3,   3],
  "mistral-small-4":       [3,   3,   3,   null, 3,  null],
  "ministral-3-3b":        [null, 3,  3,   null, null, null],

  "deepseek-v4-pro":       [2,   1,   2,   2,   2,   3],
  "deepseek-flash":        [3,   2,   3,   3,   3,   3],

  "groq-gpt-oss-120b":     [3,   2,   3,   3,   3,   null],
  "groq-gpt-oss-20b":      [null, 3,  3,   null, null, null],
};

export const TIERS: TierTable = Object.fromEntries(
  Object.entries(ROWS).map(([id, row]) => [
    id,
    Object.fromEntries(
      ORDER.flatMap((task, i) => (row[i] === null ? [] : [[task, row[i] as Tier]])),
    ),
  ]),
);
