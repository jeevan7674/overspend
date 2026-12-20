import { WORST_CASE_INTAKE_USD } from "@/lib/intake/prompt";
import { callIntakeLlm } from "@/lib/intake/provider";
import { intakeRequestSchema, parseIntakeOutput } from "@/lib/schema/intake";
import {
  checkRateLimit,
  getClientIp,
  hashIp,
  reconcileLlmBudget,
  reserveLlmBudget,
} from "@/lib/security/limits";

const INTAKE_LIMIT_PER_HOUR = 10;

export async function POST(request: Request) {
  const ipHash = hashIp(getClientIp(request));
  const rl = await checkRateLimit(`intake:${ipHash}`, INTAKE_LIMIT_PER_HOUR, 3600);
  if (!rl.allowed) {
    return Response.json(
      {
        ok: false,
        reason: "rate_limited",
        error: "You've reached the plain-English limit for this hour. You can still fill in the form below.",
      },
      {
        status: 429,
        headers: { "Retry-After": String(rl.resetSeconds) },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { ok: false, reason: "invalid_request", error: "Please enter a valid description." },
      { status: 400 },
    );
  }

  const reqParsed = intakeRequestSchema.safeParse(body);
  if (!reqParsed.success) {
    const msg = reqParsed.error.issues[0]?.message ?? "Please check your description and try again.";
    return Response.json({ ok: false, reason: "invalid_request", error: msg }, { status: 400 });
  }

  // Reserve conservative worst-case budget BEFORE calling any external LLM API.
  const budget = await reserveLlmBudget(WORST_CASE_INTAKE_USD);
  if (!budget.allowed) {
    return Response.json(
      {
        ok: false,
        reason: "daily_cap",
        error: "Today's free plain-English extraction budget is used up. Please use the manual form below.",
      },
      { status: 429 },
    );
  }

  // Never log reqParsed.data.description (privacy promise in LANDING_COPY.md).
  const llm = await callIntakeLlm(reqParsed.data.description);
  await reconcileLlmBudget(budget.key, budget.reservedUsd, llm.costUsd);

  if (!llm.ok) {
    const status = llm.reason === "not_configured" ? 503 : 502;
    return Response.json(
      { ok: false, reason: llm.reason, error: llm.message },
      { status },
    );
  }

  const validated = parseIntakeOutput(llm.rawText);
  if (!validated.ok) {
    return Response.json(
      { ok: false, reason: "invalid_llm_output", error: validated.error },
      { status: 502 },
    );
  }

  return Response.json({
    ok: true,
    lines: validated.lines,
    notes: validated.notes,
    warnings: validated.warnings,
    provider: llm.provider,
    model: llm.model,
  });
}
