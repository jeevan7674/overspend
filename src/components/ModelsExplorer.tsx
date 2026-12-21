"use client";

import { useMemo, useState } from "react";
import { MODELS, PRICES_CHECKED_ON } from "@/lib/data/models";
import { GEMINI_FLASH_ID, isClaude47Plus } from "@/lib/data/pricing-alerts";
import { TIERS } from "@/lib/data/tiers";
import { TASK_TYPES, type Provider, type TaskType } from "@/lib/engine/types";

const PROVIDER_LABELS: Record<Provider, string> = {
  openai: "OpenAI",
  anthropic: "Anthropic",
  google: "Google Gemini",
  mistral: "Mistral",
  deepseek: "DeepSeek",
  open_weight_hosted: "Open-weight (Groq)",
};

const TASK_LABELS: Record<TaskType, string> = {
  chat: "Chat",
  classification_extraction: "Classification",
  summarisation: "Summarisation",
  code_generation: "Code",
  rag_qa: "RAG Q&A",
  agentic: "Agentic",
};

const REPO = "https://github.com/jeevan7674/overspend";

type SortKey = "output" | "input" | "name";

const fmtPrice = (n: number) =>
  n < 0.1 ? `$${n.toFixed(3)}` : n % 1 === 0 ? `$${n.toFixed(2)}` : `$${n.toFixed(2)}`;

export function ModelsExplorer() {
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState<Provider | "all">("all");
  const [task, setTask] = useState<TaskType>("chat");
  const [sortBy, setSortBy] = useState<SortKey>("output");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return MODELS.filter((m) => {
      if (provider !== "all" && m.provider !== provider) return false;
      if (q && !m.displayName.toLowerCase().includes(q) && !m.id.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    }).sort((a, b) => {
      if (sortBy === "name") return a.displayName.localeCompare(b.displayName);
      if (sortBy === "input") return a.inputPerM - b.inputPerM;
      return a.outputPerM - b.outputPerM;
    });
  }, [query, provider, sortBy]);

  return (
    <div className="models-shell">
      <div className="models-controls">
        <div className="field">
          <label htmlFor="model-search">Search models</label>
          <input
            id="model-search"
            type="search"
            placeholder="e.g. flash, sonnet, gpt-4o"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>

        <div className="field">
          <label htmlFor="model-provider">Provider</label>
          <select
            id="model-provider"
            value={provider}
            onChange={(e) => setProvider(e.target.value as Provider | "all")}
          >
            <option value="all">All providers ({MODELS.length})</option>
            {Object.entries(PROVIDER_LABELS).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="model-task">Tier for task</label>
          <select
            id="model-task"
            value={task}
            onChange={(e) => setTask(e.target.value as TaskType)}
          >
            {TASK_TYPES.map((t) => (
              <option key={t} value={t}>
                {TASK_LABELS[t]}
              </option>
            ))}
          </select>
        </div>

        <div className="field">
          <label htmlFor="model-sort">Sort by</label>
          <select
            id="model-sort"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
          >
            <option value="output">Output $/1M (low → high)</option>
            <option value="input">Input $/1M (low → high)</option>
            <option value="name">Name (A → Z)</option>
          </select>
        </div>
      </div>

      <p className="models-meta">
        Showing {filtered.length} of {MODELS.length} models. Official list prices checked{" "}
        {PRICES_CHECKED_ON}.{" "}
        <a href={`${REPO}/blob/main/PRICING_SOURCES.md`}>Pricing sources</a> ·{" "}
        <a href={`${REPO}/blob/main/MODEL_TIERS.md`}>Tier methodology</a>
      </p>

      <div className="models-table-wrap">
        <table className="models-table">
          <thead>
            <tr>
              <th>Model</th>
              <th>Provider</th>
              <th className="num">Input / 1M</th>
              <th className="num">Output / 1M</th>
              <th className="num">Cached / 1M</th>
              <th className="num">Batch</th>
              <th>{TASK_LABELS[task]} tier</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((m) => {
              const tier = TIERS[m.id]?.[task];
              return (
                <tr key={m.id}>
                  <td>
                    <span className="model-name">{m.displayName}</span>
                    {m.id === GEMINI_FLASH_ID && (
                      <span className="table-badge badge-alert">Doubles Jan 1</span>
                    )}
                    {isClaude47Plus(m.id) && (
                      <span className="table-badge badge-note">+30% tokens</span>
                    )}
                  </td>
                  <td>{PROVIDER_LABELS[m.provider]}</td>
                  <td className="num">{fmtPrice(m.inputPerM)}</td>
                  <td className="num">{fmtPrice(m.outputPerM)}</td>
                  <td className="num">
                    {m.cachedInputPerM !== undefined ? fmtPrice(m.cachedInputPerM) : "—"}
                  </td>
                  <td className="num">
                    {m.batchDiscount !== undefined ? `${Math.round(m.batchDiscount * 100)}% off` : "—"}
                  </td>
                  <td>
                    {tier ? (
                      <span className={`tier-chip tier-${tier}`}>Tier {tier}</span>
                    ) : (
                      <span className="hint">Not rated</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
