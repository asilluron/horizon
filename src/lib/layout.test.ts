import { describe, expect, it } from "vitest";
import type { HorizonData, HorizonIssue, HorizonProject } from "../types";
import { computeLayout, OTHER_WORK } from "./layout";
import { axisTicks, computeInitiativeView } from "./initiativeView";
import { parseISODate, DAY, QUARTER_DAYS } from "./time";

const proj = (o: Partial<HorizonProject> & Pick<HorizonProject, "id">): HorizonProject => ({
  name: o.id,
  status: "in_progress",
  progress: 0.5,
  ...o,
});

const opts = { laneHeight: 72, laneGap: 8, showOtherWork: true };

describe("computeLayout", () => {
  it("stacks overlapping projects into rows within a lane", () => {
    const data: HorizonData = {
      initiatives: [{ id: "i1", name: "One" }],
      projects: [
        proj({ id: "a", initiativeId: "i1", startDate: "2026-01-01", targetDate: "2026-04-01" }),
        proj({ id: "b", initiativeId: "i1", startDate: "2026-02-01", targetDate: "2026-05-01" }),
        proj({ id: "c", initiativeId: "i1", startDate: "2026-05-01", targetDate: "2026-07-01" }),
      ],
    };
    const layout = computeLayout(data, opts);
    expect(layout.groups).toHaveLength(1);
    const rows = Object.fromEntries(layout.groups[0].bars.map((b) => [b.project.id, b.row]));
    expect(rows.a).toBe(0);
    expect(rows.b).toBe(1); // overlaps a
    expect(rows.c).toBe(0); // fits back into the first row
    expect(layout.groups[0].rowCount).toBe(2);
    expect(layout.groups[0].height).toBe(2 * 72 + 8);
  });

  it("routes projects without a known initiative to the Other work lane", () => {
    const data: HorizonData = {
      initiatives: [{ id: "i1", name: "One" }],
      projects: [proj({ id: "a", startDate: "2026-01-01", targetDate: "2026-02-01" })],
    };
    const layout = computeLayout(data, opts);
    expect(layout.groups[0].initiative?.name).toBe("Other work");
    const hidden = computeLayout(data, { ...opts, showOtherWork: false });
    expect(hidden.groups).toHaveLength(0);
  });

  it("puts undated projects in the unscheduled tray, never on the timeline", () => {
    const data: HorizonData = {
      initiatives: [],
      projects: [
        proj({ id: "a", startDate: "2026-01-01" }), // no target
        proj({ id: "b" }),
        proj({ id: "c", startDate: "2026-01-01", targetDate: "2026-02-01" }),
      ],
    };
    const layout = computeLayout(data, opts);
    expect(layout.unscheduled.map((p) => p.id)).toEqual(["a", "b"]);
    expect(layout.groups.flatMap((g) => g.bars).map((b) => b.project.id)).toEqual(["c"]);
  });

  it("bounds scroll range by one buffer quarter back and two forward", () => {
    const data: HorizonData = {
      initiatives: [],
      projects: [proj({ id: "a", startDate: "2026-01-01", targetDate: "2026-03-01" })],
    };
    const layout = computeLayout(data, opts);
    const quarter = QUARTER_DAYS * DAY;
    expect(layout.minTime).toBe(parseISODate("2026-01-01").getTime() - quarter);
    expect(layout.maxTime).toBe(parseISODate("2026-03-01").getTime() + DAY + 2 * quarter);
  });

  it("extends bounds to cover the release flag date", () => {
    const data: HorizonData = {
      initiatives: [],
      projects: [proj({ id: "a", startDate: "2026-01-01", targetDate: "2026-03-01" })],
      release: { name: "R", targetDate: "2026-09-01", projectIds: ["a"] },
    };
    const layout = computeLayout(data, opts);
    expect(layout.maxTime).toBe(
      parseISODate("2026-09-01").getTime() + 2 * QUARTER_DAYS * DAY
    );
  });

  it("respects an initiative filter", () => {
    const data: HorizonData = {
      initiatives: [
        { id: "i1", name: "One" },
        { id: "i2", name: "Two" },
      ],
      projects: [
        proj({ id: "a", initiativeId: "i1", startDate: "2026-01-01", targetDate: "2026-02-01" }),
        proj({ id: "b", initiativeId: "i2", startDate: "2026-01-01", targetDate: "2026-02-01" }),
      ],
    };
    const layout = computeLayout(data, { ...opts, initiativeIds: ["i2"] });
    expect(layout.groups).toHaveLength(1);
    expect(layout.groups[0].initiative?.id).toBe("i2");
  });
});

describe("computeInitiativeView", () => {
  const issue = (o: Partial<HorizonIssue> & Pick<HorizonIssue, "id">): HorizonIssue => ({
    identifier: o.id.toUpperCase(),
    title: o.id,
    state: "done",
    ...o,
  });
  const NOW = parseISODate("2026-06-15").getTime();
  const data: HorizonData = {
    initiatives: [
      { id: "i1", name: "One" },
      { id: "i2", name: "Two" },
    ],
    projects: [
      proj({
        id: "a",
        initiativeId: "i1",
        issues: [
          issue({ id: "x2", startedAt: "2026-06-03T10:00:00Z", completedAt: "2026-06-05T16:00:00Z",
                  blockedByIds: ["x1", "elsewhere"] }),
          issue({ id: "x3", state: "todo" }),
          issue({ id: "x1", startedAt: "2026-06-01T09:00:00Z", completedAt: "2026-06-02T17:00:00Z" }),
          issue({ id: "x4", state: "in_progress", startedAt: "2026-06-06T09:00:00Z",
                  blockedByIds: ["x2"] }),
        ],
      }),
      proj({ id: "b", initiativeId: "i2", issues: [issue({ id: "y1", state: "todo" })] }),
      proj({ id: "c", issues: [issue({ id: "z1", state: "todo" })] }), // no initiative
      proj({ id: "d", initiativeId: "i1" }), // no issues → no section
    ],
  };

  it("groups issues by project, started first in start order, queued last", () => {
    const m = computeInitiativeView(data, data.initiatives[0], NOW);
    expect(m.sections.map((s) => s.project.id)).toEqual(["a"]);
    expect(m.sections[0].rows.map((r) => r.issue.id)).toEqual(["x1", "x2", "x4", "x3"]);
  });

  it("keeps only blocked-by links whose endpoints are both in view", () => {
    const m = computeInitiativeView(data, data.initiatives[0], NOW);
    expect(m.links).toEqual([
      { fromId: "x1", toId: "x2" },
      { fromId: "x2", toId: "x4" },
    ]);
  });

  it("counts states and pads the time domain around earliest start and now", () => {
    const m = computeInitiativeView(data, data.initiatives[0], NOW);
    expect(m.counts).toEqual({ total: 4, completed: 2, inProgress: 1 });
    expect(m.minTime).toBeLessThan(new Date("2026-06-01T09:00:00Z").getTime());
    expect(m.maxTime).toBeGreaterThan(NOW); // open x4 bar runs to now
  });

  it("routes projects without a known initiative to Other work", () => {
    const m = computeInitiativeView(data, OTHER_WORK, NOW);
    expect(m.sections.map((s) => s.project.id)).toEqual(["c"]);
  });
});

describe("axisTicks", () => {
  const t0 = parseISODate("2026-06-01").getTime();
  it("adapts granularity to the span", () => {
    const hourly = axisTicks(t0, t0 + DAY / 2);
    expect(hourly.length).toBeGreaterThan(6); // hour steps
    const daily = axisTicks(t0, t0 + 10 * DAY);
    expect(daily).toHaveLength(11); // day steps, endpoints inclusive
    const weekly = axisTicks(t0, t0 + 60 * DAY);
    expect(weekly.length).toBeLessThanOrEqual(9); // week steps
    const monthly = axisTicks(t0, t0 + 400 * DAY);
    expect(monthly.length).toBeLessThanOrEqual(14); // month steps
  });
});
