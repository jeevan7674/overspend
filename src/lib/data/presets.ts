import type { FormLine } from "@/lib/workload-form";

export interface WorkloadPreset {
  id: string;
  label: string;
  summary: string;
  lines: FormLine[];
}

export const WORKLOAD_PRESETS: WorkloadPreset[] = [
  {
    id: "saas-support",
    label: "SaaS support + tagging",
    summary: "Chatbot on GPT-4o + overnight ticket classification on Sonnet 4.5",
    lines: [
      {
        id: "preset-chat",
        label: "Customer support chatbot",
        modelId: "gpt-4o",
        requestsPerMonth: "120000",
        avgInputTokens: "1400",
        avgOutputTokens: "320",
        taskType: "chat",
        quality: "good_enough",
        cachedPrefixPct: "50",
        batchablePct: "0",
      },
      {
        id: "preset-tag",
        label: "Overnight ticket tagging",
        modelId: "claude-sonnet-4.5",
        requestsPerMonth: "350000",
        avgInputTokens: "700",
        avgOutputTokens: "80",
        taskType: "classification_extraction",
        quality: "cheapest_that_works",
        cachedPrefixPct: "30",
        batchablePct: "100",
      },
    ],
  },
  {
    id: "coding-agent",
    label: "AI coding agent",
    summary: "High-volume code generation + PR summarisation on Opus 5.5",
    lines: [
      {
        id: "preset-code",
        label: "Autonomous coding assistant",
        modelId: "claude-opus-5.5",
        requestsPerMonth: "40000",
        avgInputTokens: "6000",
        avgOutputTokens: "1200",
        taskType: "code_generation",
        quality: "must_stay_frontier",
        cachedPrefixPct: "70",
        batchablePct: "0",
      },
      {
        id: "preset-pr",
        label: "Nightly PR & changelog summaries",
        modelId: "gpt-5.4",
        requestsPerMonth: "25000",
        avgInputTokens: "3500",
        avgOutputTokens: "400",
        taskType: "summarisation",
        quality: "good_enough",
        cachedPrefixPct: "20",
        batchablePct: "80",
      },
    ],
  },
  {
    id: "rag-docs",
    label: "Document RAG pipeline",
    summary: "Internal Q&A over long docs + bulk PDF extraction",
    lines: [
      {
        id: "preset-rag",
        label: "Internal docs Q&A",
        modelId: "gpt-6.3-astra",
        requestsPerMonth: "30000",
        avgInputTokens: "4500",
        avgOutputTokens: "450",
        taskType: "rag_qa",
        quality: "good_enough",
        cachedPrefixPct: "60",
        batchablePct: "0",
      },
      {
        id: "preset-extract",
        label: "Contract field extraction",
        modelId: "gemini-4-carbon",
        requestsPerMonth: "60000",
        avgInputTokens: "3000",
        avgOutputTokens: "250",
        taskType: "classification_extraction",
        quality: "good_enough",
        cachedPrefixPct: "40",
        batchablePct: "90",
      },
    ],
  },
];
