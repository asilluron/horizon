import { describe, expect, it } from "vitest";
import type { HorizonProject } from "../types";
import {
  displayProgress,
  issueSummary,
  paceLabel,
  releaseProgress,
  releaseStart,
  rollingStats,
} from "./progress";

const proj = (o: Partial<HorizonProject>): HorizonProject => ({
  id: "x",
  name: "X",
  status: "in_progress",
  progress: 0,
  ...o,
});

describe("displayProgress", () => {
  it("returns 1 only when status is done", () => {
    expect(displayProgress(proj({ status: "done", progress: 0.4 }))).toBe(1);
  });

  it("caps at 99% when all issues done but project not called done", () => {
    expect(displayProgress(proj({ status: "in_progress", progress: 1 }))).toBe(0.99);
  });

  it("clamps out-of-range values", () => {
    expect(displayProgress(proj({ progress: -0.2 }))).toBe(0);
    expect(displayProgress(proj({ progress: 1.7 }))).toBe(0.99);
  });
});

describe("releaseProgress", () => {
  it("weights by estimates when all projects have them", () => {
    const r = releaseProgress([
      proj({ id: "a", status: "done", progress: 1, estimateTotal: 30 }),
      proj({ id: "b", progress: 0.5, estimateTotal: 10 }),
    ]);
    expect(r.basis).toBe("estimates");
    expect(r.value).toBeCloseTo((1 * 30 + 0.5 * 10) / 40);
    expect(r.completed).toBe(1);
    expect(r.total).toBe(2);
  });

  it("falls back to issue counts, then equal weights", () => {
    const byIssues = releaseProgress([
      proj({ id: "a", progress: 0.5, issueCounts: { total: 10, completed: 5, inProgress: 1 } }),
      proj({ id: "b", progress: 0.5, issueCounts: { total: 30, completed: 15, inProgress: 0 } }),
    ]);
    expect(byIssues.basis).toBe("issues");
    const equal = releaseProgress([proj({ id: "a", progress: 0.2 }), proj({ id: "b", progress: 0.6 })]);
    expect(equal.basis).toBe("equal");
    expect(equal.value).toBeCloseTo(0.4);
  });

  it("handles an empty release", () => {
    expect(releaseProgress([]).value).toBe(0);
  });
});

describe("paceLabel", () => {
  const start = "2026-01-01";
  const target = "2026-12-31";
  const mid = new Date(2026, 6, 1).getTime(); // ~half way

  it("is on pace near expected progress", () => {
    expect(paceLabel(0.5, start, target, mid)).toBe("On pace");
  });

  it("grades ahead and behind", () => {
    expect(paceLabel(0.95, start, target, mid)).toBe("Ahead of pace");
    expect(paceLabel(0.56, start, target, mid)).toBe("Slightly ahead of pace");
    expect(paceLabel(0.44, start, target, mid)).toBe("Slightly behind pace");
    expect(paceLabel(0.1, start, target, mid)).toBe("Behind pace");
  });
});

describe("releaseStart", () => {
  it("prefers the configured start, else earliest member start", () => {
    const members = [proj({ startDate: "2026-03-01" }), proj({ startDate: "2026-01-15" })];
    expect(releaseStart({ name: "R", projectIds: [], startDate: "2026-02-01" }, members)).toBe("2026-02-01");
    expect(releaseStart({ name: "R", projectIds: [] }, members)).toBe("2026-01-15");
    expect(releaseStart({ name: "R", projectIds: [] }, [])).toBeUndefined();
  });
});

describe("rollingStats", () => {
  it("counts shipped-this-quarter, in progress, and up next", () => {
    const now = new Date(2026, 7, 15).getTime(); // Aug 15 → Q3
    const s = rollingStats(
      [
        proj({ status: "done", targetDate: "2026-07-10" }),
        proj({ status: "done", targetDate: "2026-03-10" }), // previous quarter
        proj({ status: "in_progress" }),
        proj({ status: "up_next" }),
        proj({ status: "up_next" }),
      ],
      now
    );
    expect(s).toEqual({ shippedThisQuarter: 1, inProgress: 1, upNext: 2 });
  });
});

describe("issueSummary", () => {
  it("formats the auto-summary line", () => {
    expect(issueSummary(proj({ issueCounts: { total: 22, completed: 14, inProgress: 3 } }))).toBe(
      "14 of 22 tasks complete · 3 in progress"
    );
    expect(issueSummary(proj({}))).toBeUndefined();
  });
});
