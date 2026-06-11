import { useEffect, useId, useMemo, useRef, useState } from "react";
import type { HorizonData, HorizonInitiative } from "../types";
import type { InitiativeViewModel, IssueRow } from "../lib/initiativeView";
import { axisTicks, computeInitiativeView } from "../lib/initiativeView";
import { DAY, fmtShort } from "../lib/time";

interface InitiativeViewProps {
  data: HorizonData;
  initiative: HorizonInitiative;
  now: number;
  showLinearLinks: boolean;
  onClose: () => void;
}

const AXIS_H = 30;
const SECTION_H = 38;
const ROW_H = 30;
const BAR_H = 14;
const LABEL_W = 300;
const RIGHT_PAD = 56;

/** "Jun 10, 6:44 PM" */
function fmtDateTime(t: number): string {
  const d = new Date(t);
  const h = ((d.getHours() + 11) % 12) + 1;
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${fmtShort(d)}, ${h}:${m} ${d.getHours() < 12 ? "AM" : "PM"}`;
}

/** "6:44pm" */
function fmtClock(t: number): string {
  const d = new Date(t);
  const h = ((d.getHours() + 11) % 12) + 1;
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}${d.getHours() < 12 ? "am" : "pm"}`;
}

/** True when an in-flight issue sits in a QA workflow state (purple bar). */
function isQA(r: IssueRow): boolean {
  return r.issue.state === "in_progress" && /\bqa\b/i.test(r.issue.stateName ?? "");
}

function rowTooltip(r: IssueRow): string {
  const { issue } = r;
  if (r.start === null) return `${issue.identifier} — not started`;
  const started = `Started ${fmtDateTime(r.start)}`;
  return r.end !== null
    ? `${issue.identifier} — ${started} · Completed ${fmtDateTime(r.end)}`
    : `${issue.identifier} — ${started} · ${isQA(r) ? "In QA" : "In progress"}`;
}

function truncate(s: string, max: number): string {
  return s.length > max ? `${s.slice(0, max - 1)}…` : s;
}

interface RowPlacement {
  row: IssueRow;
  /** bar/marker geometry in px */
  x1: number;
  x2: number;
  yc: number;
}

/**
 * Full drill-in for one initiative: a waterfall of every issue (grouped by
 * project) with start→completion bars and blocked-by dependency arrows.
 */
export function InitiativeView(props: InitiativeViewProps) {
  const { data, initiative, now, showLinearLinks, onClose } = props;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const model: InitiativeViewModel = useMemo(
    () => computeInitiativeView(data, initiative, now),
    [data, initiative, now]
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setWidth(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const chartLeft = LABEL_W;
  const chartRight = Math.max(width - RIGHT_PAD, chartLeft + 80);
  const xOf = (t: number) =>
    chartLeft +
    ((t - model.minTime) / (model.maxTime - model.minTime)) * (chartRight - chartLeft);
  const nowX = xOf(Math.min(Math.max(now, model.minTime), model.maxTime));

  // Assign a y to every row; remember placements for arrows.
  const placements = new Map<string, RowPlacement>();
  let y = AXIS_H;
  const sections: {
    project: (typeof model.sections)[number]["project"];
    y: number;
    done: number;
    total: number;
  }[] = [];
  for (const s of model.sections) {
    sections.push({
      project: s.project,
      y,
      done: s.rows.filter((r) => r.issue.state === "done").length,
      total: s.rows.length,
    });
    y += SECTION_H;
    for (const row of s.rows) {
      const yc = y + ROW_H / 2;
      const x1 = row.start !== null ? xOf(row.start) : nowX;
      const x2 = row.end !== null ? xOf(row.end) : nowX;
      placements.set(row.issue.id, { row, x1, x2, yc });
      y += ROW_H;
    }
  }
  const svgH = y + 12;
  const ticks = axisTicks(model.minTime, model.maxTime);
  const tight = model.maxTime - model.minTime <= 3 * DAY;
  const endLabel = (t: number) => (tight ? fmtClock(t) : fmtShort(t));
  const pct = model.counts.total
    ? Math.round((model.counts.completed / model.counts.total) * 100)
    : 0;
  const titleChars = Math.max(18, Math.floor((LABEL_W - 110) / 6.4));

  return (
    <div className="hz-iv" role="dialog" aria-label={`${initiative.name} issue breakdown`}>
      <header className="hz-iv-head">
        <button type="button" className="hz-iv-back" onClick={onClose}>
          ← All initiatives
        </button>
        <h3>{initiative.name}</h3>
        <span className="hz-iv-summary hz-mono">
          {model.counts.completed}/{model.counts.total} done
          {model.counts.inProgress > 0 && ` · ${model.counts.inProgress} in progress`}
          {` · ${pct}%`}
        </span>
      </header>
      <div className="hz-iv-scroll" ref={scrollRef}>
        {model.sections.length === 0 ? (
          <p className="hz-iv-empty">No issue data synced for this initiative.</p>
        ) : (
          width > 0 && (
            <svg width={width} height={svgH} className="hz-iv-svg">
              <defs>
                <marker
                  id={`hz-iv-arrow-${uid}`}
                  viewBox="0 0 8 8"
                  refX={7}
                  refY={4}
                  markerWidth={7}
                  markerHeight={7}
                  orient="auto-start-reverse"
                >
                  <path d="M0,0.5 L7.5,4 L0,7.5" className="hz-iv-arrowhead" />
                </marker>
              </defs>
              <g aria-hidden="true">
                {ticks.map((t) => (
                  <g key={t.time}>
                    <line
                      className="hz-iv-grid"
                      x1={xOf(t.time)}
                      y1={AXIS_H}
                      x2={xOf(t.time)}
                      y2={svgH}
                    />
                    {t.label && (
                      <text className="hz-tick hz-tick--minor" x={xOf(t.time) + 4} y={AXIS_H - 8}>
                        {t.label}
                      </text>
                    )}
                  </g>
                ))}
              </g>
              {sections.map((s) => (
                <g key={s.project.id} className="hz-iv-section">
                  <line
                    className="hz-iv-section-sep"
                    x1={0}
                    y1={s.y}
                    x2={width}
                    y2={s.y}
                  />
                  <rect
                    x={12}
                    y={s.y + SECTION_H / 2 - 4}
                    width={8}
                    height={8}
                    rx={2}
                    fill={s.project.color ?? "var(--hz-mist)"}
                  />
                  <text className="hz-iv-section-name" x={28} y={s.y + SECTION_H / 2 + 4}>
                    {truncate(s.project.name, titleChars + 8)}
                  </text>
                  <text
                    className="hz-iv-section-count hz-mono"
                    x={chartRight + RIGHT_PAD - 12}
                    y={s.y + SECTION_H / 2 + 4}
                    textAnchor="end"
                  >
                    {s.done}/{s.total} done
                  </text>
                </g>
              ))}
              {[...placements.values()].map(({ row, x1, x2, yc }) => {
                const { issue } = row;
                const linked = showLinearLinks && Boolean(issue.url);
                const content = (
                  <>
                    <title>{rowTooltip(row)}</title>
                    <rect className="hz-iv-row-bg" x={0} y={yc - ROW_H / 2} width={width} height={ROW_H} />
                    <text className="hz-iv-label" x={24} y={yc + 4}>
                      <tspan className="hz-mono hz-iv-ident">{issue.identifier}</tspan>
                      <tspan dx={8}>{truncate(issue.title, titleChars)}</tspan>
                      {linked && (
                        <tspan className="hz-iv-open" dx={6} aria-hidden="true">
                          ↗
                        </tspan>
                      )}
                    </text>
                    {row.start === null ? (
                      <path
                        className="hz-iv-queued"
                        d={`M${nowX + 10},${yc - 5} l5,5 l-5,5 l-5,-5 Z`}
                      />
                    ) : issue.state === "done" && row.end !== null ? (
                      <>
                        <rect
                          className="hz-iv-bar hz-iv-bar--done"
                          x={x1}
                          y={yc - BAR_H / 2}
                          width={Math.max(x2 - x1, 4)}
                          height={BAR_H}
                          rx={4}
                        />
                        <text className="hz-iv-end hz-mono" x={Math.max(x2, x1 + 4) + 6} y={yc + 3.5}>
                          ✓ {endLabel(row.end)}
                        </text>
                      </>
                    ) : (
                      <>
                        <rect
                          className={`hz-iv-bar ${isQA(row) ? "hz-iv-bar--qa" : "hz-iv-bar--progress"}`}
                          x={x1}
                          y={yc - BAR_H / 2}
                          width={Math.max(nowX - x1, 4)}
                          height={BAR_H}
                          rx={4}
                        />
                        <circle
                          className={`hz-iv-pulse ${isQA(row) ? "hz-iv-pulse--qa" : ""}`}
                          cx={nowX}
                          cy={yc}
                          r={3.5}
                        />
                      </>
                    )}
                  </>
                );
                return (
                  <g
                    key={issue.id}
                    className={`hz-iv-row hz-iv-row--${issue.state} ${linked ? "hz-iv-row--link" : ""}`}
                  >
                    {linked ? (
                      <a
                        href={issue.url}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${issue.identifier} in Linear`}
                      >
                        {content}
                      </a>
                    ) : (
                      content
                    )}
                  </g>
                );
              })}
              <g className="hz-iv-links" aria-hidden="true">
                {model.links.map((l) => {
                  const from = placements.get(l.fromId);
                  const to = placements.get(l.toId);
                  if (!from || !to) return null;
                  const fx = Math.max(from.x2, from.x1 + 4) + 2;
                  const fy = from.yc;
                  const tx = to.x1 - 4;
                  const ty = to.yc;
                  const bend = Math.min(Math.max(Math.abs(tx - fx) / 2, 16), 48);
                  const done = from.row.issue.state === "done" && to.row.issue.state === "done";
                  return (
                    <path
                      key={`${l.fromId}-${l.toId}`}
                      className={`hz-iv-link ${done ? "is-done" : ""}`}
                      d={`M${fx},${fy} C${fx + bend},${fy} ${tx - bend},${ty} ${tx},${ty}`}
                      markerEnd={`url(#hz-iv-arrow-${uid})`}
                    />
                  );
                })}
              </g>
              {now >= model.minTime && now <= model.maxTime && (
                <g aria-hidden="true">
                  <line className="hz-iv-now" x1={nowX} y1={AXIS_H - 4} x2={nowX} y2={svgH} />
                  <text className="hz-iv-now-label hz-mono" x={nowX + 5} y={AXIS_H + 12}>
                    Now
                  </text>
                </g>
              )}
            </svg>
          )
        )}
      </div>
    </div>
  );
}
