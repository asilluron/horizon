import type { HorizonProject, HorizonRelease } from "../types";
import { DAY, parseISODate, startOfQuarter } from "./time";

/**
 * Display fill for a project bar (0..1).
 * - 100% requires status === done ("done means *called* done") → cap at 99%.
 * - A started project at 0% renders a minimum sliver so In Progress never
 *   looks identical to Not Started (the 3px floor is applied at render time;
 *   this returns the semantic value).
 */
export function displayProgress(p: HorizonProject): number {
  if (p.status === "done") return 1;
  const clamped = Math.max(0, Math.min(1, p.progress));
  return Math.min(clamped, 0.99);
}

export type WeightBasis = "estimates" | "issues" | "equal";

export interface ReleaseProgress {
  value: number;
  basis: WeightBasis;
  completed: number;
  total: number;
}

/**
 * Release progress = scope-weighted mean of member-project progress.
 * Weight: issue-estimate total → fallback issue count → fallback equal.
 */
export function releaseProgress(projects: HorizonProject[]): ReleaseProgress {
  const total = projects.length;
  const completed = projects.filter((p) => p.status === "done").length;
  if (total === 0) return { value: 0, basis: "equal", completed, total };

  let basis: WeightBasis = "equal";
  if (projects.every((p) => (p.estimateTotal ?? 0) > 0)) basis = "estimates";
  else if (projects.every((p) => (p.issueCounts?.total ?? 0) > 0)) basis = "issues";

  const weight = (p: HorizonProject): number =>
    basis === "estimates"
      ? p.estimateTotal!
      : basis === "issues"
        ? p.issueCounts!.total
        : 1;

  const totalWeight = projects.reduce((s, p) => s + weight(p), 0);
  const value =
    projects.reduce((s, p) => s + displayProgress(p) * weight(p), 0) / totalWeight;
  return { value, basis, completed, total };
}

export const WEIGHT_BASIS_LABELS: Record<WeightBasis, string> = {
  estimates: "weighted by task estimates",
  issues: "weighted by task count",
  equal: "all features weighted equally",
};

export type Pace =
  | "Ahead of pace"
  | "Slightly ahead of pace"
  | "On pace"
  | "Slightly behind pace"
  | "Behind pace";

/**
 * Pace = actual progress vs. expected-progress-by-today (linear interpolation
 * from release start to target). Plain language only — never a burndown chart.
 */
export function paceLabel(
  actual: number,
  startDate: string,
  targetDate: string,
  now: number
): Pace {
  const start = parseISODate(startDate).getTime();
  const target = parseISODate(targetDate).getTime();
  const expected =
    target <= start ? 1 : Math.max(0, Math.min(1, (now - start) / (target - start)));
  const delta = actual - expected;
  if (delta > 0.1) return "Ahead of pace";
  if (delta > 0.03) return "Slightly ahead of pace";
  if (delta >= -0.03) return "On pace";
  if (delta >= -0.1) return "Slightly behind pace";
  return "Behind pace";
}

/** Effective release start: configured, else earliest member startDate. */
export function releaseStart(
  release: HorizonRelease,
  members: HorizonProject[]
): string | undefined {
  if (release.startDate) return release.startDate;
  const starts = members.map((p) => p.startDate).filter(Boolean) as string[];
  return starts.length ? starts.slice().sort()[0] : undefined;
}

export interface RollingStats {
  shippedThisQuarter: number;
  inProgress: number;
  upNext: number;
}

/** Open-ended mode header stats: "3 features shipped this quarter · …". */
export function rollingStats(projects: HorizonProject[], now: number): RollingStats {
  const qStart = startOfQuarter(now).getTime();
  return {
    shippedThisQuarter: projects.filter(
      (p) =>
        p.status === "done" &&
        p.targetDate &&
        parseISODate(p.targetDate).getTime() >= qStart &&
        parseISODate(p.targetDate).getTime() <= now + DAY
    ).length,
    inProgress: projects.filter((p) => p.status === "in_progress").length,
    upNext: projects.filter((p) => p.status === "up_next").length,
  };
}

/** "14 of 22 tasks complete · 3 in progress" */
export function issueSummary(p: HorizonProject): string | undefined {
  const c = p.issueCounts;
  if (!c || c.total === 0) return undefined;
  const parts = [`${c.completed} of ${c.total} tasks complete`];
  if (c.inProgress > 0) parts.push(`${c.inProgress} in progress`);
  return parts.join(" · ");
}
