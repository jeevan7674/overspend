import { ImageResponse } from "next/og";
import { getPublicReport } from "@/lib/db/store";
import { moneyRounded } from "@/lib/format";

export const alt = "Overspend LLM API cost audit savings summary";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

/**
 * Dynamic Open Graph preview image for a shared audit report.
 * Uses only PII-free figures returned by getPublicReport.
 */
export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const report = await getPublicReport(id);

  if (!report) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            padding: "80px",
            background: "#e9edf1",
            color: "#1a2230",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: 40, fontWeight: 800, marginBottom: 24 }}>Overspend</div>
          <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1 }}>
            Find out what your LLM API bill should cost.
          </div>
        </div>
      ),
      size,
    );
  }

  const annual = moneyRounded(report.analysis.annualSaving);
  const current = moneyRounded(report.analysis.currentMonthly);
  const optimised = moneyRounded(report.analysis.optimisedMonthly);
  const count = report.lines.length;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#e9edf1",
          padding: "56px",
          fontFamily: "sans-serif",
          color: "#1a2230",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#ffffff",
            borderRadius: "12px",
            padding: "56px 64px",
            borderTop: "10px solid #1a2230",
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ fontSize: 38, fontWeight: 800 }}>Overspend</div>
            <div style={{ fontSize: 24, color: "#46505f" }}>
              Shared audit · {count} workload{count === 1 ? "" : "s"}
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <div style={{ fontSize: 28, color: "#46505f" }}>Estimated annual savings</div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                fontSize: 88,
                fontWeight: 800,
                lineHeight: 1,
                background: "#ffe14d",
                padding: "14px 24px",
                alignSelf: "flex-start",
              }}
            >
              {annual}/year
            </div>
          </div>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderTop: "2px solid #c6ced8",
              paddingTop: 28,
              fontSize: 28,
            }}
          >
            <div style={{ display: "flex", gap: 12 }}>
              <span style={{ color: "#46505f" }}>Now:</span>
              <span style={{ fontWeight: 700, textDecoration: "line-through", color: "#c8102e" }}>
                {current}/mo
              </span>
            </div>
            <div style={{ display: "flex", gap: 12 }}>
              <span style={{ color: "#46505f" }}>Optimised:</span>
              <span style={{ fontWeight: 700 }}>{optimised}/mo</span>
            </div>
            <div style={{ color: "#46505f", fontSize: 24 }}>
              Prices checked {report.pricesCheckedOn}
            </div>
          </div>
        </div>
      </div>
    ),
    size,
  );
}
