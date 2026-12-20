import { describe, expect, it } from "vitest";
import { intakeRequestSchema, MAX_INTAKE_CHARS, parseIntakeOutput } from "./intake";

describe("intake request validation", () => {
  it("rejects empty or overly long descriptions", () => {
    expect(intakeRequestSchema.safeParse({ description: "short" }).success).toBe(false);
    expect(
      intakeRequestSchema.safeParse({ description: "a".repeat(MAX_INTAKE_CHARS + 1) }).success,
    ).toBe(false);
    expect(
      intakeRequestSchema.safeParse({
        description: "We run 50k support chats a month on GPT-4o with system prompts.",
      }).success,
    ).toBe(true);
  });
});

describe("parseIntakeOutput (LLM structured output validation)", () => {
  it("accepts valid JSON wrapped in markdown fences and preserves inferredFields", () => {
    const raw = `\`\`\`json
    {
      "lines": [
        {
          "label": "Support chatbot",
          "modelId": "gpt-4o",
          "requestsPerMonth": 80000,
          "avgInputTokens": 1000,
          "avgOutputTokens": 300,
          "taskType": "chat",
          "quality": "good_enough",
          "cachedPrefixShare": 0.4,
          "batchableShare": 0,
          "inferredFields": ["avgInputTokens", "avgOutputTokens", "cachedPrefixShare"]
        }
      ],
      "notes": ["Assumed average token counts for chat."]
    }
    \`\`\``;

    const result = parseIntakeOutput(raw);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines).toHaveLength(1);
    expect(result.lines[0].modelId).toBe("gpt-4o");
    expect(result.lines[0].inferredFields).toEqual([
      "avgInputTokens",
      "avgOutputTokens",
      "cachedPrefixShare",
    ]);
    expect(result.warnings).toHaveLength(0);
    expect(result.notes).toHaveLength(1);
  });

  it("rejects malformed JSON, empty lines, invalid task types, and out-of-range numbers", () => {
    expect(parseIntakeOutput("not json at all").ok).toBe(false);
    expect(parseIntakeOutput(JSON.stringify({ lines: [] })).ok).toBe(false);
    expect(
      parseIntakeOutput(
        JSON.stringify({
          lines: [
            {
              label: "Bad task",
              modelId: "gpt-4o",
              requestsPerMonth: 1000,
              avgInputTokens: 500,
              avgOutputTokens: 200,
              taskType: "magic_spells",
              quality: "good_enough",
              cachedPrefixShare: 0,
              batchableShare: 0,
            },
          ],
        }),
      ).ok,
    ).toBe(false);
    expect(
      parseIntakeOutput(
        JSON.stringify({
          lines: [
            {
              label: "Bad share",
              modelId: "gpt-4o",
              requestsPerMonth: -5,
              avgInputTokens: 500,
              avgOutputTokens: 200,
              taskType: "chat",
              quality: "good_enough",
              cachedPrefixShare: 1.5,
              batchableShare: 0,
            },
          ],
        }),
      ).ok,
    ).toBe(false);
  });

  it("defaults unknown model IDs to gpt-4o, flags modelId as inferred, and returns a warning", () => {
    const result = parseIntakeOutput(
      JSON.stringify({
        lines: [
          {
            label: "Ticket tagging",
            modelId: "invented-super-model-99",
            requestsPerMonth: 250000,
            avgInputTokens: 600,
            avgOutputTokens: 100,
            taskType: "classification_extraction",
            quality: "cheapest_that_works",
            cachedPrefixShare: 0,
            batchableShare: 0.8,
            inferredFields: ["avgInputTokens", "avgOutputTokens"],
          },
        ],
      }),
    );

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0].modelId).toBe("gpt-4o");
    expect(result.lines[0].inferredFields).toContain("modelId");
    expect(result.warnings).toHaveLength(1);
    expect(result.warnings[0]).toContain("invented-super-model-99");
  });

  it("rounds fractional token and request counts returned by the LLM", () => {
    const result = parseIntakeOutput(
      JSON.stringify({
        lines: [
          {
            label: "Weekly summary",
            modelId: "claude-sonnet-4.5",
            requestsPerMonth: 433.33,
            avgInputTokens: 1999.7,
            avgOutputTokens: 249.4,
            taskType: "summarisation",
            quality: "good_enough",
            cachedPrefixShare: 0,
            batchableShare: 0.5,
            inferredFields: [],
          },
        ],
      }),
    );
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.lines[0].requestsPerMonth).toBe(433);
    expect(result.lines[0].avgInputTokens).toBe(2000);
    expect(result.lines[0].avgOutputTokens).toBe(249);
    expect(result.lines[0].inferredFields).toContain("requestsPerMonth");
  });
});
