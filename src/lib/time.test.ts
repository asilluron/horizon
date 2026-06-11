import { describe, expect, it } from "vitest";
import {
  DAY,
  ZOOM_DAYS,
  fmtAgo,
  fmtFuzzy,
  fmtShort,
  isStale,
  msPerPx,
  parseISODate,
  quarterLabel,
  startOfQuarter,
  startOfWeek,
  ticksFor,
} from "./time";

describe("parseISODate", () => {
  it("parses as a local date", () => {
    const d = parseISODate("2026-06-10");
    expect([d.getFullYear(), d.getMonth(), d.getDate()]).toEqual([2026, 5, 10]);
  });
});

describe("formatting", () => {
  it("never renders ISO strings", () => {
    const d = parseISODate("2026-07-14");
    expect(fmtShort(d)).toBe("Jul 14");
    expect(fmtFuzzy(d)).toBe("Mid-July");
    expect(fmtFuzzy(parseISODate("2026-07-04"))).toBe("Early-July");
    expect(fmtFuzzy(parseISODate("2026-07-28"))).toBe("Late-July");
    expect(quarterLabel(parseISODate("2025-08-01"))).toBe("Q3 2025");
  });

  it("formats relative sync age", () => {
    const now = Date.now();
    const ago = (m: number) => new Date(now - m * 60_000).toISOString();
    expect(fmtAgo(ago(43), now)).toBe("Updated 43 min ago");
    expect(fmtAgo(ago(0), now)).toBe("Updated just now");
    expect(fmtAgo(ago(120), now)).toBe("Updated 2 hrs ago");
  });

  it("flags staleness after 30 minutes", () => {
    const now = Date.now();
    expect(isStale(new Date(now - 29 * 60_000).toISOString(), now)).toBe(false);
    expect(isStale(new Date(now - 31 * 60_000).toISOString(), now)).toBe(true);
  });
});

describe("scale", () => {
  it("fits the configured days into one viewport", () => {
    const width = 1200;
    expect(msPerPx("quarter", width) * width).toBeCloseTo(ZOOM_DAYS.quarter * DAY);
  });
});

describe("calendar helpers", () => {
  it("startOfWeek is a Monday", () => {
    const d = startOfWeek(parseISODate("2026-06-10").getTime()); // Wednesday
    expect(d.getDay()).toBe(1);
    expect(d.getDate()).toBe(8);
  });

  it("startOfQuarter snaps to quarter boundaries", () => {
    expect(startOfQuarter(parseISODate("2026-08-20").getTime()).getMonth()).toBe(6);
  });
});

describe("ticksFor", () => {
  const t0 = parseISODate("2026-01-01").getTime();
  const t1 = parseISODate("2026-12-31").getTime();

  it("quarter view: month minors, quarter majors", () => {
    const { minor, major } = ticksFor("quarter", t0, t1);
    expect(minor.length).toBe(12);
    expect(major.length).toBe(4);
    expect(major[2].label).toBe("Q3 2026");
  });

  it("month view: week minors, month majors", () => {
    const { minor, major } = ticksFor("month", t0, parseISODate("2026-03-01").getTime());
    expect(major.length).toBe(3);
    expect(minor.length).toBeGreaterThanOrEqual(8);
  });

  it("year view: quarter minors, year majors", () => {
    const { minor, major } = ticksFor("year", t0, t1);
    expect(minor.length).toBe(4);
    expect(major.map((m) => m.label)).toEqual(["2026"]);
  });
});
