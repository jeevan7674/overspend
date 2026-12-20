import { createHash } from "node:crypto";

/**
 * Per-IP rate limiting and daily LLM spending cap ($5/day default).
 *
 * Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL and
 * UPSTASH_REDIS_REST_TOKEN are configured (recommended for production /
 * serverless deployments). Falls back cleanly to an in-memory store for
 * local development and tests.
 */

export const DEFAULT_DAILY_LLM_BUDGET_USD = 5.0;

export function dailyBudgetUsd(): number {
  const raw = Number(process.env.DAILY_LLM_BUDGET_USD);
  if (Number.isFinite(raw) && raw > 0 && raw <= DEFAULT_DAILY_LLM_BUDGET_USD) {
    return raw;
  }
  return DEFAULT_DAILY_LLM_BUDGET_USD;
}

export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "127.0.0.1";
}

/** One-way hash so raw visitor IPs are never stored in logs or the database. */
export function hashIp(ip: string): string {
  const salt = process.env.IP_HASH_SALT ?? "overspend-dev-salt";
  return createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 24);
}

function upstashConfig() {
  const url = process.env.UPSTASH_REDIS_REST_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN;
  if (!url || !token) return null;
  return { url: url.replace(/\/$/, ""), token };
}

async function upstashPipeline(commands: (string | number)[][]): Promise<unknown[] | null> {
  const cfg = upstashConfig();
  if (!cfg) return null;
  const res = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(commands),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as { result: unknown }[];
  return data.map((d) => d.result);
}

// ── In-memory fallback (local dev & unit tests) ──────────────────────────
const memWindows = new Map<string, { count: number; resetAt: number }>();
const memSpendMicros = new Map<string, number>();

export function __resetMemoryLimitsForTest() {
  memWindows.clear();
  memSpendMicros.clear();
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetSeconds: number;
  backend: "upstash" | "memory";
}

export async function checkRateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  const cfg = upstashConfig();
  if (cfg) {
    try {
      const results = await upstashPipeline([
        ["INCR", `rl:${key}`],
        ["EXPIRE", `rl:${key}`, windowSeconds, "NX"],
        ["TTL", `rl:${key}`],
      ]);
      if (results && typeof results[0] === "number") {
        const count = results[0];
        const ttl = typeof results[2] === "number" && results[2] > 0 ? results[2] : windowSeconds;
        return {
          allowed: count <= limit,
          remaining: Math.max(0, limit - count),
          resetSeconds: ttl,
          backend: "upstash",
        };
      }
    } catch {
      // Fail over to in-memory limiter if Upstash is temporarily unreachable.
    }
  }

  const now = Date.now();
  const entry = memWindows.get(key);
  if (!entry || entry.resetAt <= now) {
    memWindows.set(key, { count: 1, resetAt: now + windowSeconds * 1000 });
    return {
      allowed: true,
      remaining: Math.max(0, limit - 1),
      resetSeconds: windowSeconds,
      backend: "memory",
    };
  }
  entry.count += 1;
  return {
    allowed: entry.count <= limit,
    remaining: Math.max(0, limit - entry.count),
    resetSeconds: Math.max(1, Math.ceil((entry.resetAt - now) / 1000)),
    backend: "memory",
  };
}

function todayKey(now = new Date()): string {
  return `llm_spend_micros:${now.toISOString().slice(0, 10)}`;
}

export interface BudgetReservation {
  allowed: boolean;
  spentUsd: number;
  budgetUsd: number;
  reservedUsd: number;
  key: string;
}

/**
 * Atomically reserves `estimatedUsd` against today's daily LLM cap before
 * issuing an API call. Stored as integer micro-dollars ($1 = 1,000,000) to
 * avoid floating-point drift.
 */
export async function reserveLlmBudget(
  estimatedUsd: number,
  budget = dailyBudgetUsd(),
): Promise<BudgetReservation> {
  const key = todayKey();
  const reserveMicros = Math.ceil(estimatedUsd * 1_000_000);
  const budgetMicros = Math.floor(budget * 1_000_000);

  const cfg = upstashConfig();
  if (cfg) {
    try {
      const results = await upstashPipeline([
        ["INCRBY", key, reserveMicros],
        ["EXPIRE", key, 172_800, "NX"],
      ]);
      if (results && typeof results[0] === "number") {
        const nextTotal = results[0];
        if (nextTotal > budgetMicros) {
          // Roll back the failed reservation so other checks see the true spend.
          await upstashPipeline([["DECRBY", key, reserveMicros]]);
          return {
            allowed: false,
            spentUsd: (nextTotal - reserveMicros) / 1_000_000,
            budgetUsd: budget,
            reservedUsd: 0,
            key,
          };
        }
        return {
          allowed: true,
          spentUsd: nextTotal / 1_000_000,
          budgetUsd: budget,
          reservedUsd: reserveMicros / 1_000_000,
          key,
        };
      }
    } catch {
      // Fall through to in-memory ledger.
    }
  }

  const current = memSpendMicros.get(key) ?? 0;
  if (current + reserveMicros > budgetMicros) {
    return {
      allowed: false,
      spentUsd: current / 1_000_000,
      budgetUsd: budget,
      reservedUsd: 0,
      key,
    };
  }
  const next = current + reserveMicros;
  memSpendMicros.set(key, next);
  return {
    allowed: true,
    spentUsd: next / 1_000_000,
    budgetUsd: budget,
    reservedUsd: reserveMicros / 1_000_000,
    key,
  };
}

/**
 * Adjusts today's ledger after the provider call returns actual token usage
 * (or 0 if the call failed before billing).
 */
export async function reconcileLlmBudget(
  key: string,
  reservedUsd: number,
  actualUsd: number,
): Promise<void> {
  const deltaMicros = Math.round((actualUsd - reservedUsd) * 1_000_000);
  if (deltaMicros === 0) return;

  const cfg = upstashConfig();
  if (cfg) {
    try {
      await upstashPipeline([["INCRBY", key, deltaMicros]]);
      return;
    } catch {
      // Fall through to in-memory ledger.
    }
  }
  const current = memSpendMicros.get(key) ?? 0;
  memSpendMicros.set(key, Math.max(0, current + deltaMicros));
}
