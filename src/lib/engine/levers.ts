import {
  COMMITTED_CAPACITY_DISCOUNT,
  MAX_TIER_FOR_QUALITY,
  ROUTABLE_SHARE,
} from "./assumptions";
import { monthlyCost, monthlyListCost } from "./cost";
import type { ModelCatalog, ModelPrice, Tier, WorkloadLine } from "./types";

/**
 * Levers are applied in this fixed order. Each lever's saving is measured
 * against the cost left after the previous levers, so savings never overlap
 * and always add up to (current cost − optimised cost).
 *
 * Why this order:
 * 1. downgrade first: it changes which model (and so which cache/batch prices) apply.
 * 2. routing next: it also changes models, for the easy share of traffic.
 * 3. caching, then 4. batch: both are discounts on whatever models are now in use.
 * 5. committed capacity last: a flat discount on the final bill.
 */
export const LEVER_ORDER = [
  "downgrade",
  "routing",
  "caching",
  "batch",
  "committed",
] as const;
export type Lever = (typeof LEVER_ORDER)[number];

export interface LeverStep {
  lever: Lever;
  /** Monthly cost after this lever, in USD. */
  costAfter: number;
  /** Monthly saving from this lever alone, in USD. Never negative. */
  saving: number;
  applied: boolean;
  note: string;
}

export interface ModelOption {
  modelId: string;
  displayName: string;
  tier: Tier | undefined;
  /** Monthly list cost of this line's full volume on this model. */
  listCost: number;
}

export interface LineAnalysis {
  lineId: string;
  currentModelId: string;
  currentCost: number;
  recommendedModelId: string;
  routedModelId: string | null;
  routedShare: number;
  steps: LeverStep[];
  optimisedCost: number;
  totalSaving: number;
  /** The three cheapest models that meet the quality need, by list cost. */
  topOptions: ModelOption[];
}

interface PlanState {
  primary: ModelPrice;
  routed: ModelPrice | null;
  routedShare: number;
  useCaching: boolean;
  useBatch: boolean;
  committed: boolean;
}

function findModel(catalog: ModelCatalog, id: string): ModelPrice {
  const model = catalog.models.find((m) => m.id === id);
  if (!model) throw new Error(`Unknown model id: ${id}`);
  return model;
}

function tierOf(catalog: ModelCatalog, line: WorkloadLine, modelId: string): Tier | undefined {
  return catalog.tiers[modelId]?.[line.taskType];
}

function planCost(line: WorkloadLine, s: PlanState): number {
  const options = { useCaching: s.useCaching, useBatch: s.useBatch };
  const primaryShare = 1 - s.routedShare;
  const primaryCost = monthlyCost(
    { ...line, requestsPerMonth: line.requestsPerMonth * primaryShare },
    s.primary,
    options,
  );
  const routedCost = s.routed
    ? monthlyCost(
        { ...line, requestsPerMonth: line.requestsPerMonth * s.routedShare },
        s.routed,
        options,
      )
    : 0;
  const total = primaryCost + routedCost;
  return s.committed ? total * (1 - COMMITTED_CAPACITY_DISCOUNT) : total;
}

/** Models whose tier for this task meets the user's quality need, cheapest first. */
export function eligibleModels(line: WorkloadLine, catalog: ModelCatalog): ModelOption[] {
  const maxTier = MAX_TIER_FOR_QUALITY[line.quality];
  return catalog.models
    .map((m) => ({
      modelId: m.id,
      displayName: m.displayName,
      tier: tierOf(catalog, line, m.id),
      listCost: monthlyListCost(line, m),
    }))
    .filter((o) => o.tier !== undefined && o.tier <= maxTier)
    .sort((a, b) => a.listCost - b.listCost);
}

export function analyseLine(line: WorkloadLine, catalog: ModelCatalog): LineAnalysis {
  const current = findModel(catalog, line.modelId);
  const options = eligibleModels(line, catalog);

  let state: PlanState = {
    primary: current,
    routed: null,
    routedShare: 0,
    useCaching: false,
    useBatch: false,
    committed: false,
  };
  const currentCost = planCost(line, state);
  const steps: LeverStep[] = [];

  const record = (lever: Lever, next: PlanState, note: string) => {
    const before = planCost(line, state);
    const after = planCost(line, next);
    // A lever that would not save money is skipped, not applied at a loss.
    if (after < before) {
      state = next;
      steps.push({ lever, costAfter: after, saving: before - after, applied: true, note });
    } else {
      steps.push({ lever, costAfter: before, saving: 0, applied: false, note });
    }
  };

  // 1. Downgrade: the eligible model that is cheapest once its own caching and
  // batch prices are counted. Picking by list price alone can choose a model
  // that has no caching over one that would end up cheaper with it.
  const bestTarget = options
    .map((o) => findModel(catalog, o.modelId))
    .map((m) => ({ m, cost: monthlyCost(line, m, { useCaching: true, useBatch: true }) }))
    .sort((a, b) => a.cost - b.cost)[0]?.m;
  if (bestTarget && bestTarget.id !== current.id) {
    const tier = tierOf(catalog, line, bestTarget.id);
    record(
      "downgrade",
      { ...state, primary: bestTarget },
      `Move to ${bestTarget.displayName}, the cheapest model rated tier ${tier} or better for this task once caching and batch are counted.`,
    );
  } else {
    record("downgrade", state, "Already on the cheapest model that meets your quality need.");
  }

  // 2. Routing: send the easy share of requests to the cheapest tiered model.
  const routable = ROUTABLE_SHARE[line.taskType];
  const budget = catalog.models
    .filter((m) => tierOf(catalog, line, m.id) !== undefined)
    .sort((a, b) => monthlyListCost(line, a) - monthlyListCost(line, b))[0];
  if (budget && budget.id !== state.primary.id && line.quality !== "cheapest_that_works") {
    record(
      "routing",
      { ...state, routed: budget, routedShare: routable },
      `Route an assumed ${Math.round(routable * 100)}% of easy requests to ${budget.displayName}; the rest stay on ${state.primary.displayName}.`,
    );
  } else {
    record("routing", state, "No cheaper model to route easy requests to.");
  }

  // 3. Prompt caching on the repeated prefix.
  record(
    "caching",
    { ...state, useCaching: true },
    `Cache the repeated ${Math.round(line.cachedPrefixShare * 100)}% of each prompt.`,
  );

  // 4. Batch pricing on traffic that can wait 24 hours.
  record(
    "batch",
    { ...state, useBatch: true },
    `Send the ${Math.round(line.batchableShare * 100)}% of requests that can wait to the batch API.`,
  );

  // 5. Meterline committed capacity.
  record(
    "committed",
    { ...state, committed: true },
    `Meterline committed capacity: assumed flat ${COMMITTED_CAPACITY_DISCOUNT * 100}% off list price.`,
  );

  const optimisedCost = planCost(line, state);
  return {
    lineId: line.id,
    currentModelId: current.id,
    currentCost,
    recommendedModelId: state.primary.id,
    routedModelId: state.routed?.id ?? null,
    routedShare: state.routedShare,
    steps,
    optimisedCost,
    totalSaving: currentCost - optimisedCost,
    topOptions: options.slice(0, 3),
  };
}

export interface WorkloadAnalysis {
  lines: LineAnalysis[];
  currentMonthly: number;
  optimisedMonthly: number;
  monthlySaving: number;
  annualSaving: number;
  savingByLever: Record<Lever, number>;
}

export function analyseWorkload(
  lines: WorkloadLine[],
  catalog: ModelCatalog,
): WorkloadAnalysis {
  const analysed = lines.map((l) => analyseLine(l, catalog));
  const savingByLever = Object.fromEntries(LEVER_ORDER.map((l) => [l, 0])) as Record<
    Lever,
    number
  >;
  for (const a of analysed) {
    for (const s of a.steps) savingByLever[s.lever] += s.saving;
  }
  const currentMonthly = analysed.reduce((sum, a) => sum + a.currentCost, 0);
  const optimisedMonthly = analysed.reduce((sum, a) => sum + a.optimisedCost, 0);
  const monthlySaving = currentMonthly - optimisedMonthly;
  return {
    lines: analysed,
    currentMonthly,
    optimisedMonthly,
    monthlySaving,
    annualSaving: monthlySaving * 12,
    savingByLever,
  };
}
