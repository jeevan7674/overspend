import { randomBytes } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { MODELS, PRICES_CHECKED_ON } from "@/lib/data/models";
import { TIERS } from "@/lib/data/tiers";
import { analyseWorkload, type WorkloadAnalysis } from "@/lib/engine/levers";
import type { WorkloadLine } from "@/lib/engine/types";
import type { LeadKind } from "@/lib/schema/lead";

const CATALOG = { models: MODELS, tiers: TIERS };
const DEV_STORE_PATH = join(tmpdir(), "overspend-dev-store.json");

export type StorageBackend = "supabase" | "local-dev";

/** Strictly PII-free projection safe to render on /report/[id] and OG images. */
export interface PublicReport {
  id: string;
  createdAt: string;
  pricesCheckedOn: string;
  lines: WorkloadLine[];
  analysis: WorkloadAnalysis;
}

export interface LeadRecordInput {
  email: string;
  company: string;
  kind: LeadKind;
  reportId: string;
  monthlySaving: number;
  annualSaving: number;
  ipHash: string;
}

interface StoredReportRow {
  id: string;
  created_at: string;
  lines: WorkloadLine[];
  current_monthly: number;
  optimised_monthly: number;
  monthly_saving: number;
  annual_saving: number;
  prices_checked_on: string;
}

interface StoredLeadRow {
  email: string;
  company: string | null;
  kind: LeadKind;
  report_id: string;
  monthly_saving: number;
  annual_saving: number;
  ip_hash: string;
  created_at: string;
}

interface DevStoreFile {
  reports: Record<string, StoredReportRow>;
  leads: StoredLeadRow[];
}

function supabaseConfig() {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return { url: url.replace(/\/$/, ""), serviceKey };
}

export function activeStorageBackend(): StorageBackend {
  return supabaseConfig() ? "supabase" : "local-dev";
}

function newReportId(): string {
  return randomBytes(9).toString("base64url");
}

function rowToPublicReport(row: StoredReportRow): PublicReport {
  // Always recompute analysis from the stored lines using the deterministic engine
  // so every figure is guaranteed consistent and zero PII fields are projected.
  return {
    id: row.id,
    createdAt: row.created_at,
    pricesCheckedOn: row.prices_checked_on,
    lines: row.lines,
    analysis: analyseWorkload(row.lines, CATALOG),
  };
}

async function readDevStore(): Promise<DevStoreFile> {
  try {
    const raw = await readFile(DEV_STORE_PATH, "utf8");
    return JSON.parse(raw) as DevStoreFile;
  } catch {
    return { reports: {}, leads: [] };
  }
}

async function writeDevStore(store: DevStoreFile): Promise<void> {
  await writeFile(DEV_STORE_PATH, JSON.stringify(store), "utf8");
}

export async function saveReport(
  lines: WorkloadLine[],
): Promise<{ report: PublicReport; storage: StorageBackend }> {
  const analysis = analyseWorkload(lines, CATALOG);
  const id = newReportId();
  const createdAt = new Date().toISOString();
  const row: StoredReportRow = {
    id,
    created_at: createdAt,
    lines,
    current_monthly: analysis.currentMonthly,
    optimised_monthly: analysis.optimisedMonthly,
    monthly_saving: analysis.monthlySaving,
    annual_saving: analysis.annualSaving,
    prices_checked_on: PRICES_CHECKED_ON,
  };

  const cfg = supabaseConfig();
  if (cfg) {
    const res = await fetch(`${cfg.url}/rest/v1/reports`, {
      method: "POST",
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Supabase insert report failed: ${res.status}`);
    }
    return { report: rowToPublicReport(row), storage: "supabase" };
  }

  const store = await readDevStore();
  store.reports[id] = row;
  await writeDevStore(store);
  return { report: rowToPublicReport(row), storage: "local-dev" };
}

export async function getPublicReport(id: string): Promise<PublicReport | null> {
  if (!/^[A-Za-z0-9_-]{6,32}$/.test(id)) return null;

  const cfg = supabaseConfig();
  if (cfg) {
    const url = `${cfg.url}/rest/v1/reports?id=eq.${encodeURIComponent(id)}&select=id,created_at,lines,current_monthly,optimised_monthly,monthly_saving,annual_saving,prices_checked_on&limit=1`;
    const res = await fetch(url, {
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
      },
      cache: "no-store",
    });
    if (!res.ok) return null;
    const rows = (await res.json()) as StoredReportRow[];
    if (!rows.length) return null;
    return rowToPublicReport(rows[0]);
  }

  const store = await readDevStore();
  const row = store.reports[id];
  return row ? rowToPublicReport(row) : null;
}

export async function saveLead(input: LeadRecordInput): Promise<StorageBackend> {
  const row: StoredLeadRow = {
    email: input.email.toLowerCase(),
    company: input.company.trim() || null,
    kind: input.kind,
    report_id: input.reportId,
    monthly_saving: input.monthlySaving,
    annual_saving: input.annualSaving,
    ip_hash: input.ipHash,
    created_at: new Date().toISOString(),
  };

  const cfg = supabaseConfig();
  if (cfg) {
    const res = await fetch(`${cfg.url}/rest/v1/leads`, {
      method: "POST",
      headers: {
        apikey: cfg.serviceKey,
        Authorization: `Bearer ${cfg.serviceKey}`,
        "Content-Type": "application/json",
        Prefer: "return=minimal",
      },
      body: JSON.stringify(row),
      cache: "no-store",
    });
    if (!res.ok) {
      throw new Error(`Supabase insert lead failed: ${res.status}`);
    }
    return "supabase";
  }

  const store = await readDevStore();
  store.leads.push(row);
  await writeDevStore(store);
  return "local-dev";
}
