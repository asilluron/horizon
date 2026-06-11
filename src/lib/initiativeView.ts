import type {
  HorizonData,
  HorizonInitiative,
  HorizonIssue,
  HorizonProject,
} from "../types";
import type { Tick } from "./time";
import { DAY, fmtShort, startOfDay, startOfMonth, startOfWeek } from "./time";
import { OTHER_WORK } from "./layout";

/** One issue row in the initiative waterfall. Times are ms timestamps. */
export interface IssueRow {
  issue: HorizonIssue;
  project: HorizonProject;
  /** null → not yet started (rendered as a queued marker at the Now line). */
  start: number | null;
  /** null → still in progress (bar runs to the Now line, open-ended). */
  end: number | null;
}

export interface IssueSection {
  project: HorizonProject;
  rows: IssueRow[];
}

/** A dependency edge: `from` must finish before `to` can finish. */
export interface IssueLink {
  fromId: string;
  toId: string;
}

export interface InitiativeViewModel {
  initiative: HorizonInitiative;
  sections: IssueSection[];
  links: IssueLink[];
  /** Chart time domain (padded). */
  minTime: number;
  maxTime: number;
  counts: { total: number; completed: number; inProgress: number };
}

function rowFor(issue: HorizonIssue, project: HorizonProject): IssueRow {
  const start = issue.startedAt ? new Date(issue.startedAt).getTime() : null;
  const end = issue.completedAt ? new Date(issue.completedAt).getTime() : null;
  return { issue, project, start: start ?? end, end };
}

/** Sort: started first (by start time), then queued (stable). */
function compareRows(a: IssueRow, b: IssueRow): number {
  if (a.start !== null && b.start !== null) return a.start - b.start;
  if (a.start !== null) return -1;
  if (b.start !== null) return 1;
  return 0;
}

/**
 * Build the drill-in model for one initiative: issues grouped by project,
 * ordered by start time, plus blocked-by edges between issues in view.
 */
export function computeInitiativeView(
  data: HorizonData,
  initiative: HorizonInitiative,
  now: number
): InitiativeViewModel {
  const known = new Set(data.initiatives.map((i) => i.id));
  const projects = data.projects.filter((p) =>
    initiative.id === OTHER_WORK.id
      ? !p.initiativeId || !known.has(p.initiativeId)
      : p.initiativeId === initiative.id
  );

  const sections: IssueSection[] = projects
    .map((project) => ({
      project,
      rows: (project.issues ?? []).map((i) => rowFor(i, project)).sort(compareRows),
    }))
    .filter((s) => s.rows.length > 0)
    .sort((a, b) => (a.rows[0]?.start ?? Infinity) - (b.rows[0]?.start ?? Infinity));

  const inView = new Set(
    sections.flatMap((s) => s.rows.map((r) => r.issue.id))
  );
  const links: IssueLink[] = [];
  for (const s of sections) {
    for (const { issue } of s.rows) {
      for (const fromId of issue.blockedByIds ?? []) {
        if (inView.has(fromId)) links.push({ fromId, toId: issue.id });
      }
    }
  }

  let total = 0;
  let completed = 0;
  let inProgress = 0;
  const times: number[] = [];
  for (const s of sections) {
    for (const r of s.rows) {
      total += 1;
      if (r.issue.state === "done") completed += 1;
      else if (r.issue.state === "in_progress") inProgress += 1;
      if (r.start !== null) times.push(r.start);
      times.push(r.end ?? now);
    }
  }

  const lo = times.length ? Math.min(...times) : now - DAY;
  const hi = Math.max(times.length ? Math.max(...times) : now, now);
  const pad = Math.max((hi - lo) * 0.06, DAY / 8);

  return {
    initiative,
    sections,
    links,
    minTime: lo - pad,
    maxTime: hi + pad,
    counts: { total, completed, inProgress },
  };
}

const HOUR = DAY / 24;

/**
 * Axis ticks for the chart's fixed span. Issues often complete within hours,
 * so this adapts from hour ticks all the way up to month ticks.
 */
export function axisTicks(from: number, to: number): Tick[] {
  const span = to - from;
  const ticks: Tick[] = [];
  if (span <= 3 * DAY) {
    const step = span <= HOUR * 12 ? HOUR : span <= DAY ? 3 * HOUR : 6 * HOUR;
    const d = startOfDay(from);
    for (let t = d.getTime(); t <= to; t += step) {
      if (t < from) continue;
      const dt = new Date(t);
      const label =
        dt.getHours() === 0
          ? fmtShort(dt)
          : `${((dt.getHours() + 11) % 12) + 1}${dt.getHours() < 12 ? "am" : "pm"}`;
      ticks.push({ time: t, label });
    }
  } else if (span <= 21 * DAY) {
    const d = startOfDay(from);
    while (d.getTime() <= to) {
      if (d.getTime() >= from) ticks.push({ time: d.getTime(), label: fmtShort(d) });
      d.setDate(d.getDate() + 1);
    }
  } else if (span <= 120 * DAY) {
    const d = startOfWeek(from);
    while (d.getTime() <= to) {
      if (d.getTime() >= from) ticks.push({ time: d.getTime(), label: fmtShort(d) });
      d.setDate(d.getDate() + 7);
    }
  } else {
    const d = startOfMonth(from);
    while (d.getTime() <= to) {
      if (d.getTime() >= from) ticks.push({ time: d.getTime(), label: fmtShort(d) });
      d.setMonth(d.getMonth() + 1);
    }
  }
  return ticks;
}
