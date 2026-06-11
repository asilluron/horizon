import { describe, expect, it } from "vitest";
import type { HorizonData, HorizonProject } from "../types";
import { computeLayout } from "./layout";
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
