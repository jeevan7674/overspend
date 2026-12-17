import { MODELS } from "@/lib/data/models";
import { analyseWorkload } from "@/lib/engine/levers";
import type { ModelCatalog, WorkloadLine } from "@/lib/engine/types";

/**
 * The sample bill on the landing page. It is not hand-written: it is this
 * workload run through the real engine with the real price table at build
 * time, so the page can never show a saving the calculator wouldn't.
 */
export const EXAMPLE_WORKLOAD: WorkloadLine[] = [
  {
    id: "support-bot",
    label: "Support chatbot",
    modelId: "gpt-4o",
    requestsPerMonth: 40_000,
    avgInputTokens: 3_000,
    avgOutputTokens: 400,
    taskType: "chat",
    quality: "good_enough",
    cachedPrefixShare: 0.7,
    batchableShare: 0,
  },
  {
    id: "ticket-tagging",
    label: "Nightly ticket tagging",
    modelId: "gpt-4o",
    requestsPerMonth: 200_000,
    avgInputTokens: 800,
    avgOutputTokens: 30,
    taskType: "classification_extraction",
    quality: "cheapest_that_works",
    cachedPrefixShare: 0.8,
    batchableShare: 1,
  },
];

// Quality tiers are added with MODEL_TIERS.md; until then the engine can only
// apply levers that don't need them (caching, batch, committed capacity).
export const EXAMPLE_CATALOG: ModelCatalog = { models: MODELS, tiers: {} };

export function exampleAnalysis() {
  return analyseWorkload(EXAMPLE_WORKLOAD, EXAMPLE_CATALOG);
}
