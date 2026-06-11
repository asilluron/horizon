import type { KeyboardEvent } from "react";
import type { HorizonProject, ZoomLevel } from "../types";
import { STATUS_LABELS } from "../types";
import type { BarPlacement } from "../lib/layout";
import { displayProgress } from "../lib/progress";
import { parseISODate } from "../lib/time";
import { BAR_RADIUS, BEAM_WIDTH } from "../tokens";

export interface ProjectBarProps {
  placement: BarPlacement;
  x: number;
  w: number;
  y: number;
  h: number;
  zoom: ZoomLevel;
  detailMode: boolean;
  now: number;
  nowX: number;
  uid: string;
  selected: boolean;
  animDelay?: number;
  xOf: (t: number) => number;
  onSelect: (p: HorizonProject) => void;
}

const STARTED_SLIVER_PX = 3;

/**
 * The three-state visual grammar:
 * solid past (done) · filling present (in progress) · sketched future (hatch).
 */
export function ProjectBar(props: ProjectBarProps) {
  const { placement, x, w, y, h, zoom, detailMode, now, nowX, uid, selected } = props;
  const p = placement.project;
  const dp = displayProgress(p);
  const isDone = p.status === "done";
  const isStarted = p.status === "in_progress";
  const isFuture = p.status === "up_next" || p.status === "exploring";
  const fillW = isDone
    ? w
    : isStarted
      ? Math.max(STARTED_SLIVER_PX, dp * w)
      : dp * w;

  const isPast = placement.end < now;
  const underBeam = x < nowX + BEAM_WIDTH / 2 && x + w > nowX - BEAM_WIDTH / 2;
  const pct = `${Math.round(dp * 100)}%`;
  const fontW = zoom === "year" ? 5.5 : 7;
  const name = p.icon ? `${p.icon} ${p.name}` : p.name;
  const labelInside = w > name.length * fontW + 48;
  const showPct = isStarted && w > 72 && zoom !== "year";
  const showCheck = isDone && w > 36;
  const clipId = `${uid}-clip-${p.id}`;
  const label = `${p.name}, ${STATUS_LABELS[p.status]}, ${pct} complete`;

  const onKeyDown = (e: KeyboardEvent<SVGGElement>) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      props.onSelect(p);
    }
  };

  const cls = [
    "hz-bar",
    `hz-bar--${p.status}`,
    isPast ? "hz-past" : "",
    underBeam ? "hz-under-beam" : "",
    selected ? "hz-selected" : "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <g
      className={cls}
      transform={`translate(${x}, ${y})`}
      tabIndex={0}
      role="button"
      aria-label={label}
      onClick={() => props.onSelect(p)}
      onKeyDown={onKeyDown}
      style={props.animDelay != null ? { animationDelay: `${props.animDelay}ms` } : undefined}
    >
      <title>{label}</title>
      <clipPath id={clipId}>
        <rect width={w} height={h} rx={BAR_RADIUS} />
      </clipPath>
      <rect className="hz-bar-base" width={w} height={h} rx={BAR_RADIUS} />
      {isFuture && (
        <rect width={w} height={h} rx={BAR_RADIUS} fill={`url(#${uid}-hatch)`} />
      )}
      {fillW > 0 && !isFuture && (
        <rect
          className="hz-bar-fill"
          width={fillW}
          height={h}
          fill={`url(#${uid}-ember)`}
          clipPath={`url(#${clipId})`}
        />
      )}
      {p.color && (
        <rect className="hz-bar-stripe" width={3} height={h} fill={p.color} clipPath={`url(#${clipId})`} />
      )}
      {labelInside ? (
        <text className="hz-bar-label" x={10} y={h / 2 + 4}>
          {name}
        </text>
      ) : (
        <text className="hz-bar-label hz-bar-label--outside" x={w + 8} y={h / 2 + 4}>
          {zoom === "year" ? p.name.slice(0, 18) : name}
        </text>
      )}
      {showPct && (
        <text className="hz-bar-pct" x={w - (showCheck ? 28 : 10)} y={h / 2 + 4} textAnchor="end">
          {pct}
        </text>
      )}
      {showCheck && (
        <g className="hz-bar-check" transform={`translate(${w - 18}, ${h / 2})`} aria-hidden="true">
          <circle r={7} />
          <path d="M -3 0 L -1 2.5 L 3.5 -2.5" fill="none" strokeWidth={1.6} />
        </g>
      )}
      {(detailMode || zoom === "month") &&
        p.milestones?.map((m) => {
          if (!m.targetDate) return null;
          const mt = parseISODate(m.targetDate).getTime();
          const mx = props.xOf(mt) - x;
          if (mx < 6 || mx > w - 6) return null;
          const state = m.completed ? "done" : mt < now ? "overdue" : "open";
          return (
            <g key={m.id} className={`hz-milestone hz-milestone--${state}`}>
              <title>{`${m.name} · ${m.completed ? "Done" : "Due"}`}</title>
              <rect
                x={mx - 4}
                y={h / 2 - 4}
                width={8}
                height={8}
                transform={`rotate(45 ${mx} ${h / 2})`}
              />
            </g>
          );
        })}
    </g>
  );
}
