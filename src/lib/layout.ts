import type { HorizonData, HorizonInitiative, HorizonProject } from "../types";
import { DAY, QUARTER_DAYS, parseISODate } from "./time";

export interface BarPlacement {
  project: HorizonProject;
  /** ms timestamps */
  start: number;
  end: number;
  /** row index within its lane group */
  row: number;
}

export interface LaneGroup {
  initiative: HorizonInitiative | null;
  bars: BarPlacement[];
  rowCount: number;
  /** y offset in px, set by stackGroups */
  y: number;
  height: number;
}

export interface TimelineLayout {
  groups: LaneGroup[];
  totalHeight: number;
  unscheduled: HorizonProject[];
  /** scrollable bounds: earliest start − 1 quarter … latest end + 2 quarters */
  minTime: number;
  maxTime: number;
}

export const OTHER_WORK: HorizonInitiative = { id: "__other__", name: "Other work" };

function isScheduled(p: HorizonProject): boolean {
  return Boolean(p.startDate && p.targetDate);
}

/** Greedy interval row assignment so overlapping bars stack within a lane. */
function assignRows(bars: Omit<BarPlacement, "row">[]): BarPlacement[] {
  const sorted = [...bars].sort((a, b) => a.start - b.start);
  const rowEnds: number[] = [];
  return sorted.map((b) => {
    let row = rowEnds.findIndex((end) => b.start >= end + DAY);
    if (row === -1) {
      row = rowEnds.length;
      rowEnds.push(b.end);
    } else {
      rowEnds[row] = b.end;
    }
    return { ...b, row };
  });
}

export interface LayoutOptions {
  laneHeight: number;
  laneGap: number;
  showOtherWork: boolean;
  /** Restrict to these initiative ids (undefined → all). */
  initiativeIds?: string[];
}

export function computeLayout(data: HorizonData, opts: LayoutOptions): TimelineLayout {
  const { laneHeight, laneGap, showOtherWork, initiativeIds } = opts;
  const initiatives = [...data.initiatives].sort(
    (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0)
  );
  const known = new Set(initiatives.map((i) => i.id));
  const included = (p: HorizonProject) =>
    !initiativeIds ||
    (p.initiativeId != null && initiativeIds.includes(p.initiativeId));

  const visible = data.projects.filter(included);
  const unscheduled = visible.filter((p) => !isScheduled(p));
  const scheduled = visible.filter(isScheduled);

  const byLane = new Map<string, HorizonProject[]>();
  for (const p of scheduled) {
    const laneId =
      p.initiativeId && known.has(p.initiativeId) ? p.initiativeId : OTHER_WORK.id;
    if (laneId === OTHER_WORK.id && !showOtherWork) continue;
    const list = byLane.get(laneId) ?? [];
    list.push(p);
    byLane.set(laneId, list);
  }

  const laneOrder: (HorizonInitiative | null)[] = [
    ...initiatives.filter((i) => byLane.has(i.id)),
    ...(byLane.has(OTHER_WORK.id) ? [OTHER_WORK] : []),
  ];

  let y = 0;
  const groups: LaneGroup[] = laneOrder.map((initiative) => {
    const projects = byLane.get(initiative!.id) ?? [];
    const bars = assignRows(
      projects.map((project) => ({
        project,
        start: parseISODate(project.startDate!).getTime(),
        end: parseISODate(project.targetDate!).getTime() + DAY, // inclusive end
      }))
    );
    const rowCount = Math.max(1, ...bars.map((b) => b.row + 1));
    const height = rowCount * laneHeight + laneGap;
    const group: LaneGroup = {
      initiative: initiative === OTHER_WORK ? OTHER_WORK : initiative,
      bars,
      rowCount,
      y,
      height,
    };
    y += height;
    return group;
  });

  const allBars = groups.flatMap((g) => g.bars);
  const quarter = QUARTER_DAYS * DAY;
  const now = Date.now();
  const minTime = allBars.length
    ? Math.min(...allBars.map((b) => b.start)) - quarter
    : now - quarter;
  let maxEnd = allBars.length ? Math.max(...allBars.map((b) => b.end)) : now;
  if (data.release?.targetDate)
    maxEnd = Math.max(maxEnd, parseISODate(data.release.targetDate).getTime());
  const maxTime = maxEnd + 2 * quarter;

  return { groups, totalHeight: y, unscheduled, minTime, maxTime };
}

/** Mean display progress for a lane's mini-meter in the left rail. */
export function laneProgress(group: LaneGroup): number {
  if (group.bars.length === 0) return 0;
  const sum = group.bars.reduce(
    (s, b) => s + Math.max(0, Math.min(1, b.project.progress)),
    0
  );
  return sum / group.bars.length;
}
