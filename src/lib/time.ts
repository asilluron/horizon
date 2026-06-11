import type { ZoomLevel } from "../types";

export const DAY = 86_400_000;
export const QUARTER_DAYS = 91.25;

/** How many days fit in one viewport width at each zoom level. */
export const ZOOM_DAYS: Record<ZoomLevel, number> = {
  month: 76, // ~2.5 months; week gridlines
  quarter: 3 * QUARTER_DAYS, // 3 quarters; month gridlines (default)
  year: 3 * 365, // 3 years; quarter gridlines
};

export const ZOOM_ORDER: ZoomLevel[] = ["month", "quarter", "year"];

export function msPerPx(zoom: ZoomLevel, viewportWidth: number): number {
  return (ZOOM_DAYS[zoom] * DAY) / Math.max(viewportWidth, 1);
}

export function parseISODate(iso: string): Date {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

export function startOfDay(t: number): Date {
  const d = new Date(t);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function startOfWeek(t: number): Date {
  const d = startOfDay(t);
  const dow = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - dow);
  return d;
}

export function startOfMonth(t: number): Date {
  const d = new Date(t);
  return new Date(d.getFullYear(), d.getMonth(), 1);
}

export function startOfQuarter(t: number): Date {
  const d = new Date(t);
  return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
}

export function startOfYear(t: number): Date {
  return new Date(new Date(t).getFullYear(), 0, 1);
}

export interface Tick {
  time: number;
  label?: string;
}

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");

function* iterate(
  from: number,
  to: number,
  start: (t: number) => Date,
  next: (d: Date) => void
): Generator<Date> {
  const d = start(from);
  while (d.getTime() <= to) {
    if (d.getTime() >= from) yield new Date(d.getTime());
    next(d);
  }
}

/** Gridline ticks for the visible range at a given zoom. */
export function ticksFor(
  zoom: ZoomLevel,
  from: number,
  to: number
): { minor: Tick[]; major: Tick[] } {
  const minor: Tick[] = [];
  const major: Tick[] = [];
  if (zoom === "month") {
    for (const d of iterate(from, to, startOfWeek, (d) => d.setDate(d.getDate() + 7)))
      minor.push({ time: d.getTime(), label: fmtShort(d) });
    for (const d of iterate(from, to, startOfMonth, (d) => d.setMonth(d.getMonth() + 1)))
      major.push({ time: d.getTime(), label: `${MONTHS[d.getMonth()]} ${d.getFullYear()}` });
  } else if (zoom === "quarter") {
    for (const d of iterate(from, to, startOfMonth, (d) => d.setMonth(d.getMonth() + 1)))
      minor.push({ time: d.getTime(), label: MONTHS[d.getMonth()] });
    for (const d of iterate(from, to, startOfQuarter, (d) => d.setMonth(d.getMonth() + 3)))
      major.push({ time: d.getTime(), label: quarterLabel(d) });
  } else {
    for (const d of iterate(from, to, startOfQuarter, (d) => d.setMonth(d.getMonth() + 3)))
      minor.push({ time: d.getTime(), label: `Q${Math.floor(d.getMonth() / 3) + 1}` });
    for (const d of iterate(from, to, startOfYear, (d) => d.setFullYear(d.getFullYear() + 1)))
      major.push({ time: d.getTime(), label: String(d.getFullYear()) });
  }
  return { minor, major };
}

/** "Q3 2025" */
export function quarterLabel(d: Date | number): string {
  const date = typeof d === "number" ? new Date(d) : d;
  return `Q${Math.floor(date.getMonth() / 3) + 1} ${date.getFullYear()}`;
}

/** "Jul 14" — never ISO strings. */
export function fmtShort(d: Date | number): string {
  const date = typeof d === "number" ? new Date(d) : d;
  return `${MONTHS[date.getMonth()]} ${date.getDate()}`;
}

const MONTHS_FULL =
  "January February March April May June July August September October November December".split(" ");

/** "Mid-July" — fuzzy date for the stakeholder zoom level. */
export function fmtFuzzy(d: Date | number): string {
  const date = typeof d === "number" ? new Date(d) : d;
  const day = date.getDate();
  const part = day <= 10 ? "Early" : day <= 20 ? "Mid" : "Late";
  return `${part}-${MONTHS_FULL[date.getMonth()]}`;
}

/** Zoom-appropriate date label: fuzzy at quarter/year, exact at month. */
export function fmtForZoom(d: Date | number, zoom: ZoomLevel): string {
  return zoom === "month" ? fmtShort(d) : fmtFuzzy(d);
}

/** "Updated 43 min ago" relative label. */
export function fmtAgo(iso: string, now: number): string {
  const mins = Math.max(0, Math.round((now - new Date(iso).getTime()) / 60_000));
  if (mins < 1) return "Updated just now";
  if (mins < 60) return `Updated ${mins} min ago`;
  const hours = Math.round(mins / 60);
  return `Updated ${hours} hr${hours === 1 ? "" : "s"} ago`;
}

export function isStale(iso: string, now: number): boolean {
  return now - new Date(iso).getTime() > 30 * 60_000;
}
