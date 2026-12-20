import { describe, expect, it } from "vitest";
import { getPublicReport, saveLead, saveReport } from "./store";

describe("report persistence and PII stripping", () => {
  it("stores a lead with email and company but never returns PII from getPublicReport", async () => {
    const lines = [
      {
        id: "line-test-1",
        label: "Support chat",
        modelId: "gpt-4o",
        requestsPerMonth: 50_000,
        avgInputTokens: 1000,
        avgOutputTokens: 300,
        taskType: "chat" as const,
        quality: "good_enough" as const,
        cachedPrefixShare: 0.4,
        batchableShare: 0,
      },
    ];

    const { report } = await saveReport(lines);
    await saveLead({
      email: "founder@secret-company.example",
      company: "Secret Company Inc.",
      kind: "meterline_cta",
      reportId: report.id,
      monthlySaving: report.analysis.monthlySaving,
      annualSaving: report.analysis.annualSaving,
      ipHash: "abc123def456",
    });

    const publicReport = await getPublicReport(report.id);
    expect(publicReport).not.toBeNull();
    const serialized = JSON.stringify(publicReport);
    expect(serialized).not.toContain("founder@secret-company.example");
    expect(serialized).not.toContain("Secret Company Inc.");
    expect(serialized).not.toContain("abc123def456");
    expect(publicReport?.analysis.currentMonthly).toBeGreaterThan(0);
    expect(publicReport?.analysis.annualSaving).toBeCloseTo(
      publicReport!.analysis.monthlySaving * 12,
      2,
    );
  });

  it("rejects malformed report ids cleanly", async () => {
    expect(await getPublicReport("../etc/passwd")).toBeNull();
    expect(await getPublicReport("short")).toBeNull();
  });
});
