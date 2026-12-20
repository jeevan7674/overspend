import { saveLead, saveReport } from "@/lib/db/store";
import { sendReportEmail } from "@/lib/email/resend";
import { leadRequestSchema } from "@/lib/schema/lead";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/security/limits";

const LEAD_LIMIT_PER_HOUR = 10;

export async function POST(request: Request) {
  const ipHash = hashIp(getClientIp(request));
  const rl = await checkRateLimit(`leads:${ipHash}`, LEAD_LIMIT_PER_HOUR, 3600);
  if (!rl.allowed) {
    return Response.json(
      { ok: false, error: "Too many submissions from this connection. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.resetSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = leadRequestSchema.safeParse(body);
  if (!parsed.success) {
    const msg = parsed.error.issues[0]?.message ?? "Please check your details and try again.";
    return Response.json({ ok: false, error: msg }, { status: 400 });
  }

  try {
    const { report, storage } = await saveReport(parsed.data.lines);
    await saveLead({
      email: parsed.data.email,
      company: parsed.data.company,
      kind: parsed.data.kind,
      reportId: report.id,
      monthlySaving: report.analysis.monthlySaving,
      annualSaving: report.analysis.annualSaving,
      ipHash,
    });

    const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
    const reportPath = `/report/${report.id}`;
    const reportUrl = `${baseUrl}${reportPath}`;

    const email = await sendReportEmail({
      to: parsed.data.email,
      kind: parsed.data.kind,
      reportUrl,
      currentMonthly: report.analysis.currentMonthly,
      optimisedMonthly: report.analysis.optimisedMonthly,
      annualSaving: report.analysis.annualSaving,
    });

    return Response.json({
      ok: true,
      reportId: report.id,
      reportPath,
      reportUrl,
      emailSent: email.sent,
      emailStatus: email.status,
      storage,
    });
  } catch {
    return Response.json(
      { ok: false, error: "Couldn't save your report right now. Please try again." },
      { status: 500 },
    );
  }
}
