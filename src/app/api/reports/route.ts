import { saveReport } from "@/lib/db/store";
import { createReportRequestSchema } from "@/lib/schema/lead";
import { checkRateLimit, getClientIp, hashIp } from "@/lib/security/limits";

const REPORT_LIMIT_PER_HOUR = 15;

export async function POST(request: Request) {
  const ipHash = hashIp(getClientIp(request));
  const rl = await checkRateLimit(`reports:${ipHash}`, REPORT_LIMIT_PER_HOUR, 3600);
  if (!rl.allowed) {
    return Response.json(
      { ok: false, error: "Too many saved reports from this connection. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.resetSeconds) } },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON body." }, { status: 400 });
  }

  const parsed = createReportRequestSchema.safeParse(body);
  if (!parsed.success) {
    return Response.json(
      { ok: false, error: "Please fix the invalid workload fields before creating a share link." },
      { status: 400 },
    );
  }

  try {
    const { report, storage } = await saveReport(parsed.data.lines);
    const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || new URL(request.url).origin).replace(/\/$/, "");
    return Response.json({
      ok: true,
      id: report.id,
      path: `/report/${report.id}`,
      url: `${baseUrl}/report/${report.id}`,
      storage,
    });
  } catch {
    return Response.json(
      { ok: false, error: "Couldn't save your report right now. Please try again." },
      { status: 500 },
    );
  }
}
