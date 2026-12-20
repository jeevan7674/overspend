import {
  buildIntakeSystemPrompt,
  INTAKE_TIMEOUT_MS,
  MAX_INTAKE_OUTPUT_TOKENS,
} from "@/lib/intake/prompt";

export type IntakeProviderResult =
  | { ok: true; rawText: string; provider: "gemini" | "openai"; model: string; costUsd: number }
  | { ok: false; reason: "not_configured" | "provider_error" | "timeout"; message: string; costUsd: number };

/**
 * Conservative USD/1M token rates used for post-call daily budget accounting.
 * Slightly above official list prices for Gemini 3.1 Flash-Lite and GPT-6 Luna
 * so rounding never undercounts spend.
 */
const RATES = {
  gemini: { inputPerM: 0.3, outputPerM: 1.6 },
  openai: { inputPerM: 0.15, outputPerM: 0.6 },
};

function estimateUsd(provider: "gemini" | "openai", inputTokens: number, outputTokens: number): number {
  const r = RATES[provider];
  return (inputTokens * r.inputPerM + outputTokens * r.outputPerM) / 1_000_000;
}

/**
 * Calls the configured cheap LLM provider to turn plain English into JSON.
 * PRIVACY GUARANTEE: this module never logs the user's description text.
 */
export async function callIntakeLlm(description: string): Promise<IntakeProviderResult> {
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const preferred = process.env.INTAKE_PROVIDER;

  const useOpenAi = preferred === "openai" ? Boolean(openaiKey) : !geminiKey && Boolean(openaiKey);
  const useGemini = preferred === "gemini" ? Boolean(geminiKey) : !useOpenAi && Boolean(geminiKey);

  if (!useGemini && !useOpenAi) {
    return {
      ok: false,
      reason: "not_configured",
      message: "Plain-English extraction isn't configured yet. Please fill in the form below.",
      costUsd: 0,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), INTAKE_TIMEOUT_MS);

  try {
    if (useGemini && geminiKey) {
      const model = process.env.INTAKE_MODEL || "gemini-3.1-flash-lite";
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiKey,
        },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: buildIntakeSystemPrompt() }] },
          contents: [{ role: "user", parts: [{ text: description }] }],
          generationConfig: {
            temperature: 0,
            maxOutputTokens: MAX_INTAKE_OUTPUT_TOKENS,
            responseMimeType: "application/json",
          },
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!res.ok) {
        return {
          ok: false,
          reason: "provider_error",
          message: "The intake service returned an error. Please use the manual form below.",
          costUsd: 0,
        };
      }

      const data = (await res.json()) as {
        candidates?: { content?: { parts?: { text?: string }[] } }[];
        usageMetadata?: { promptTokenCount?: number; candidatesTokenCount?: number };
      };
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "";
      const inputTokens = data.usageMetadata?.promptTokenCount ?? 1500;
      const outputTokens = data.usageMetadata?.candidatesTokenCount ?? 600;
      return {
        ok: true,
        rawText,
        provider: "gemini",
        model,
        costUsd: estimateUsd("gemini", inputTokens, outputTokens),
      };
    }

    if (useOpenAi && openaiKey) {
      const model = process.env.INTAKE_MODEL || "gpt-6-luna";
      const res = await fetch("https://api.openai.com/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${openaiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0,
          max_tokens: MAX_INTAKE_OUTPUT_TOKENS,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: buildIntakeSystemPrompt() },
            { role: "user", content: description },
          ],
        }),
        signal: controller.signal,
        cache: "no-store",
      });

      if (!res.ok) {
        return {
          ok: false,
          reason: "provider_error",
          message: "The intake service returned an error. Please use the manual form below.",
          costUsd: 0,
        };
      }

      const data = (await res.json()) as {
        choices?: { message?: { content?: string } }[];
        usage?: { prompt_tokens?: number; completion_tokens?: number };
      };
      const rawText = data.choices?.[0]?.message?.content ?? "";
      const inputTokens = data.usage?.prompt_tokens ?? 1500;
      const outputTokens = data.usage?.completion_tokens ?? 600;
      return {
        ok: true,
        rawText,
        provider: "openai",
        model,
        costUsd: estimateUsd("openai", inputTokens, outputTokens),
      };
    }

    return {
      ok: false,
      reason: "not_configured",
      message: "Plain-English extraction isn't configured yet. Please fill in the form below.",
      costUsd: 0,
    };
  } catch (err) {
    const isAbort = err instanceof Error && err.name === "AbortError";
    return {
      ok: false,
      reason: isAbort ? "timeout" : "provider_error",
      message: isAbort
        ? "Taking too long to read your description. Please try again or fill in the form below."
        : "Couldn't reach the intake service. Please fill in the form below.",
      costUsd: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}
