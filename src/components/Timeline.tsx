import { useEffect, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent } from "react";
import type { HorizonProject, HorizonRelease } from "../types";
import type { TimelineLayout } from "../lib/layout";
import type { PanZoom } from "../hooks/usePanZoom";
import { fmtShort, parseISODate, quarterLabel, ticksFor } from "../lib/time";
import { AXIS_HEIGHT, barHeight, laneHeight } from "../tokens";
import { Defs } from "./Defs";
import { NowBeam } from "./NowBeam";
import { ProjectBar } from "./ProjectBar";

export interface TimelineProps {
  width: number;
  height: number;
  layout: TimelineLayout;
  pz: PanZoom;
  now: number;
  detailMode: boolean;
  loading?: boolean;
  release?: HorizonRelease;
  uid: string;
  selectedId?: string;
  onSelect: (p: HorizonProject | null) => void;
}

const ZOOM_WHEEL_THRESHOLD = 60;

export function Timeline(props: TimelineProps) {
  const { width, layout, pz, now, detailMode, uid, selectedId } = props;
  const rootRef = useRef<HTMLDivElement>(null);
  const pzRef = useRef(pz);
  pzRef.current = pz;

  const contentHeight = AXIS_HEIGHT + Math.max(layout.totalHeight, 1) + 24;
  const svgHeight = Math.max(contentHeight, props.height);
  const nowX = pz.xOf(now);
  const laneH = laneHeight(pz.zoom);
  const barH = barHeight(pz.zoom);

  // First-load draw-in choreography window.
  const [animating, setAnimating] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setAnimating(false), 1200);
    return () => clearTimeout(t);
  }, []);

  // Native wheel listener (React's synthetic wheel can't preventDefault).
  const zoomAccum = useRef(0);
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      const p = pzRef.current;
      if (e.ctrlKey || e.metaKey) {
        e.preventDefault();
        zoomAccum.current += e.deltaY;
        const anchor = e.clientX - el.getBoundingClientRect().left;
        if (zoomAccum.current > ZOOM_WHEEL_THRESHOLD) {
          p.zoomStep(1, anchor);
          zoomAccum.current = 0;
        } else if (zoomAccum.current < -ZOOM_WHEEL_THRESHOLD) {
          p.zoomStep(-1, anchor);
          zoomAccum.current = 0;
        }
        return;
      }
      const dx = e.shiftKey && e.deltaX === 0 ? e.deltaY : e.deltaX;
      if (dx !== 0) {
        e.preventDefault();
        p.panBy(dx);
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  // Drag-to-pan with click suppression.
  const drag = useRef({ active: false, lastX: 0, moved: 0 });
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    drag.current = { active: true, lastX: e.clientX, moved: 0 };
    (e.target as Element).setPointerCapture?.(e.pointerId);
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.lastX;
    drag.current.lastX = e.clientX;
    drag.current.moved += Math.abs(dx);
    if (dx !== 0) pz.panBy(-dx);
  };
  const onPointerUp = () => {
    drag.current.active = false;
  };
  const onClickCapture = (e: ReactMouseEvent<HTMLDivElement>) => {
    if (drag.current.moved > 4) {
      e.stopPropagation();
      e.preventDefault();
    }
  };

  const onKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === "ArrowLeft") pz.panBy(-width / 10);
    else if (e.key === "ArrowRight") pz.panBy(width / 10);
    else if (e.key === "+" || e.key === "=") pz.zoomStep(-1);
    else if (e.key === "-" || e.key === "_") pz.zoomStep(1);
    else if (e.key === "Home" || e.key === "0") pz.backToNow();
    else return;
    e.preventDefault();
  };

  if (props.loading) {
    return (
      <div className="hz-canvas-inner" ref={rootRef}>
        <svg width={width} height={svgHeight} className="hz-svg" aria-busy="true">
          <Defs uid={uid} />
          {[0, 1, 2, 3].map((lane) =>
            [0, 1].map((i) => (
              <rect
                key={`${lane}-${i}`}
                className="hz-ghost"
                x={(width / 3) * i + lane * 60 + 30}
                y={AXIS_HEIGHT + lane * 72 + 18}
                width={width / 4}
                height={36}
                rx={10}
              />
            ))
          )}
          <NowBeam x={pz.xOf(now)} height={svgHeight} now={now} uid={uid} />
        </svg>
      </div>
    );
  }

  const { minor, major } = ticksFor(pz.zoom, pz.timeAt(-80), pz.timeAt(width + 80));
  const buffer = width / 2;
  const flagDate = props.release?.targetDate
    ? parseISODate(props.release.targetDate).getTime()
    : null;

  return (
    <div
      className="hz-canvas-inner"
      ref={rootRef}
      role="application"
      aria-label="Roadmap timeline. Use left and right arrows to pan, plus and minus to zoom."
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerUp}
      onPointerCancel={onPointerUp}
      onClickCapture={onClickCapture}
      onKeyDown={onKeyDown}
    >
      <svg width={width} height={svgHeight} className="hz-svg">
        <Defs uid={uid} />
        <g className="hz-grid" aria-hidden="true">
          {minor.map((t) => (
            <g key={`mi-${t.time}`}>
              <line
                className="hz-grid-minor"
                x1={pz.xOf(t.time)}
                y1={AXIS_HEIGHT}
                x2={pz.xOf(t.time)}
                y2={svgHeight}
              />
              {t.label && (
                <text className="hz-tick hz-tick--minor" x={pz.xOf(t.time) + 4} y={AXIS_HEIGHT - 6}>
                  {t.label}
                </text>
              )}
            </g>
          ))}
          {major.map((t) => (
            <g key={`ma-${t.time}`}>
              <line
                className="hz-grid-major"
                x1={pz.xOf(t.time)}
                y1={0}
                x2={pz.xOf(t.time)}
                y2={svgHeight}
              />
              {t.label && (
                <text className="hz-tick hz-tick--major" x={pz.xOf(t.time) + 6} y={14}>
                  {t.label}
                </text>
              )}
            </g>
          ))}
          {layout.groups.map((g) => (
            <line
              key={`sep-${g.initiative?.id}`}
              className="hz-lane-sep"
              x1={0}
              y1={AXIS_HEIGHT + g.y + g.height}
              x2={width}
              y2={AXIS_HEIGHT + g.y + g.height}
            />
          ))}
        </g>
        {layout.groups.map((g, gi) =>
          g.bars.map((b) => {
            const x = pz.xOf(b.start);
            const w = Math.max(2, (b.end - b.start) / pz.mpp);
            if (x > width + buffer || x + w < -buffer) return null; // virtualize
            const y = AXIS_HEIGHT + g.y + b.row * laneH + (laneH - barH) / 2;
            return (
              <ProjectBar
                key={b.project.id}
                placement={b}
                x={x}
                w={w}
                y={y}
                h={barH}
                zoom={pz.zoom}
                detailMode={detailMode}
                now={now}
                nowX={nowX}
                uid={uid}
                selected={b.project.id === selectedId}
                animDelay={animating ? gi * 30 : undefined}
                xOf={pz.xOf}
                onSelect={props.onSelect}
              />
            );
          })
        )}
        {flagDate != null && (
          <g className="hz-flag" aria-hidden="true">
            <line x1={pz.xOf(flagDate)} y1={0} x2={pz.xOf(flagDate)} y2={svgHeight} />
            <g transform={`translate(${pz.xOf(flagDate)}, 26)`}>
              <text x={6} y={4}>{`⚑ ${props.release!.name} · ${fmtShort(flagDate)}`}</text>
            </g>
          </g>
        )}
        <NowBeam x={nowX} height={svgHeight} now={now} uid={uid} />
      </svg>
      <div className="hz-breadcrumb hz-mono" aria-live="polite">
        {quarterLabel(pz.timeAt(12))}
      </div>
      {pz.isAwayFromNow && (
        <button type="button" className="hz-back-to-now" onClick={() => pz.backToNow()}>
          Back to now
        </button>
      )}
    </div>
  );
}
