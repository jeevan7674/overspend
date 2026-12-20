"use client";

import { useState } from "react";
import type { WorkloadAnalysis } from "@/lib/engine/levers";
import type { WorkloadLine } from "@/lib/engine/types";
import { moneyRounded } from "@/lib/format";
import type { LeadKind } from "@/lib/schema/lead";

function copyFor(analysis: WorkloadAnalysis): {
  kind: LeadKind;
  heading: string;
  body: string;
  button: string;
} {
  if (analysis.monthlySaving < 50) {
    return {
      kind: "price_drop_alert",
      heading: "Tell me when prices drop",
      body: "There isn't much to save today. Leave your email and we'll let you know when provider prices change enough to matter.",
      button: "Notify me",
    };
  }
  if (analysis.monthlySaving > 1000) {
    return {
      kind: "meterline_cta",
      heading: `Lock in ${moneyRounded(analysis.annualSaving)}/year with Meterline`,
      body: "At your volume, Meterline's committed-capacity pricing can take another 20% off your bill. Get this report emailed to you with a clean link to share internally.",
      button: "Email report & talk to Meterline",
    };
  }
  return {
    kind: "report_link",
    heading: "Email me this report",
    body: "We'll send a copy with a public link you can share with your team. Your email and company name are never shown on the shared link.",
    button: "Send report link",
  };
}

export function LeadCapture({
  analysis,
  lines,
}: {
  analysis: WorkloadAnalysis;
  lines: WorkloadLine[];
}) {
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    reportPath: string;
    reportUrl: string;
    emailSent?: boolean;
    emailStatus?: string;
    copied?: boolean;
    storage?: string;
  } | null>(null);

  if (analysis.currentMonthly === 0) return null;

  const copy = copyFor(analysis);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, company, kind: copy.kind, lines }),
      });
      const data = (await res.json()) as
        | {
            ok: true;
            reportPath: string;
            reportUrl: string;
            emailSent: boolean;
            emailStatus: string;
            storage: string;
          }
        | { ok: false; error: string };
      if (!res.ok || !data.ok) {
        setError("error" in data ? data.error : "Couldn't save your report right now.");
        return;
      }
      setResult({
        reportPath: data.reportPath,
        reportUrl: data.reportUrl,
        emailSent: data.emailSent,
        emailStatus: data.emailStatus,
        storage: data.storage,
      });
      setEmail("");
      setCompany("");
    } catch {
      setError("Network error while saving your report. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleShareOnly = async () => {
    setError(null);
    setSharing(true);
    try {
      const res = await fetch("/api/reports", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lines }),
      });
      const data = (await res.json()) as
        | { ok: true; path: string; url: string; storage: string }
        | { ok: false; error: string };
      if (!res.ok || !data.ok) {
        setError("error" in data ? data.error : "Couldn't create a share link right now.");
        return;
      }
      setResult({
        reportPath: data.path,
        reportUrl: data.url,
        storage: data.storage,
      });
    } catch {
      setError("Network error while creating the link. Please try again.");
    } finally {
      setSharing(false);
    }
  };

  const handleCopy = async () => {
    if (!result) return;
    try {
      await navigator.clipboard.writeText(result.reportUrl);
      setResult((prev) => (prev ? { ...prev, copied: true } : prev));
    } catch {
      // Clipboard API may be unavailable; user can copy the visible link.
    }
  };

  return (
    <section className="lead-capture" aria-labelledby="lead-heading">
      <h3 id="lead-heading">{copy.heading}</h3>
      <p className="hint">{copy.body}</p>

      <form onSubmit={handleSubmit} className="lead-form">
        <div className="field">
          <label htmlFor="lead-email">Work email</label>
          <input
            id="lead-email"
            type="email"
            required
            autoComplete="email"
            placeholder="you@company.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={submitting}
          />
        </div>
        <div className="field">
          <label htmlFor="lead-company">
            Company <span className="optional">(optional, never shown on shared link)</span>
          </label>
          <input
            id="lead-company"
            type="text"
            maxLength={120}
            autoComplete="organization"
            placeholder="Acme Inc."
            value={company}
            onChange={(e) => setCompany(e.target.value)}
            disabled={submitting}
          />
        </div>

        <button type="submit" className="button button-compact" disabled={submitting}>
          {submitting ? "Saving…" : copy.button}
        </button>
      </form>

      <div className="share-row">
        <button
          type="button"
          className="link-button"
          onClick={handleShareOnly}
          disabled={sharing || submitting}
        >
          {sharing ? "Creating link…" : "Or create a shareable link without giving an email"}
        </button>
      </div>

      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}

      {result && (
        <div className="lead-success" role="status">
          <p>
            <strong>Report saved.</strong>{" "}
            {result.emailSent
              ? "We emailed you the link."
              : result.emailStatus === "not_configured"
                ? "Email delivery isn't configured in this environment yet — copy your link below."
                : result.emailStatus === "provider_error"
                  ? "We saved your report, though email sending failed — copy your link below."
                  : "Share it anywhere — no email or company name is included."}
          </p>
          <div className="share-link-box">
            <a href={result.reportPath}>{result.reportUrl}</a>
            <button type="button" className="button-inline" onClick={handleCopy}>
              {result.copied ? "Copied" : "Copy link"}
            </button>
          </div>
          {result.storage === "local-dev" && (
            <p className="hint">
              Saved to local dev storage because Supabase credentials aren&apos;t set in this
              environment.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
