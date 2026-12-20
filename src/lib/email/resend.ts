import { moneyRounded } from "@/lib/format";
import type { LeadKind } from "@/lib/schema/lead";

export type EmailSendResult =
  | { sent: true; status: "sent" }
  | { sent: false; status: "not_configured" | "provider_error" };

function subjectFor(kind: LeadKind, annualSaving: number): string {
  if (kind === "price_drop_alert") {
    return "You're on Overspend's price-drop alert list";
  }
  return `Your Overspend audit: ${moneyRounded(annualSaving)}/year in potential savings`;
}

function escapeHtml(s: string): string {
  return s
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

/**
 * Sends the saved audit report link via Resend REST API.
 * Gracefully returns `{ sent: false, status: "not_configured" }` when
 * RESEND_API_KEY is missing so local dev still works cleanly.
 */
export async function sendReportEmail(params: {
  to: string;
  kind: LeadKind;
  reportUrl: string;
  currentMonthly: number;
  optimisedMonthly: number;
  annualSaving: number;
}): Promise<EmailSendResult> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false, status: "not_configured" };

  const from = process.env.EMAIL_FROM || "Overspend <reports@overspend.dev>";
  const subject = subjectFor(params.kind, params.annualSaving);
  const safeUrl = escapeHtml(params.reportUrl);

  const text =
    params.kind === "price_drop_alert"
      ? [
          "Thanks for running an audit on Overspend.",
          "Your setup is already efficient today. We'll email you when provider prices drop enough to unlock meaningful savings.",
          "",
          `View or share your report (no email or company name is shown): ${params.reportUrl}`,
        ].join("\n")
      : [
          "Your Overspend LLM cost audit is ready.",
          `Current spend: ${moneyRounded(params.currentMonthly)}/month`,
          `Optimised spend: ${moneyRounded(params.optimisedMonthly)}/month`,
          `Estimated savings: ${moneyRounded(params.annualSaving)}/year`,
          "",
          `View or share your report (no email or company name is shown): ${params.reportUrl}`,
          "",
          params.kind === "meterline_cta"
            ? "Because your potential savings exceed $1,000/month, someone from Meterline can walk through committed-capacity pricing with you."
            : "Every price in the report links to its official provider page.",
        ].join("\n");

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:560px;margin:0 auto;color:#1a2230;line-height:1.5">
      <h1 style="font-size:22px;margin-bottom:8px">Overspend</h1>
      ${
        params.kind === "price_drop_alert"
          ? `<p>Your setup is already efficient today. We'll let you know when provider prices drop enough to matter.</p>`
          : `<p>Your LLM cost audit is ready.</p>
             <p style="font-size:18px;font-weight:700;background:#ffe14d;display:inline-block;padding:4px 8px">
               Save ${escapeHtml(moneyRounded(params.annualSaving))}/year
             </p>
             <p>Current spend: <strong>${escapeHtml(moneyRounded(params.currentMonthly))}/month</strong><br/>
                Optimised spend: <strong>${escapeHtml(moneyRounded(params.optimisedMonthly))}/month</strong></p>`
      }
      <p style="margin:24px 0">
        <a href="${safeUrl}" style="background:#1a2230;color:#ffffff;padding:12px 20px;border-radius:6px;text-decoration:none;font-weight:600">
          Open your shareable report
        </a>
      </p>
      <p style="font-size:13px;color:#46505f">
        This link strips your email and company name so it's safe to share with your team.
      </p>
    </div>
  `;

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ from, to: [params.to], subject, text, html }),
      cache: "no-store",
    });
    return res.ok ? { sent: true, status: "sent" } : { sent: false, status: "provider_error" };
  } catch {
    return { sent: false, status: "provider_error" };
  }
}
