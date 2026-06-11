import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { ZoomLevel } from "../types";
import { DAY, ZOOM_DAYS, ZOOM_ORDER, msPerPx } from "../lib/time";

export interface PanZoomOptions {
  width: number;
  minTime: number;
  maxTime: number;
  initialZoom?: ZoomLevel;
  initialCenter?: number;
  now?: number;
  onChange?: (centerTime: number, zoom: ZoomLevel) => void;
}

/** Center time that places `now` at 40% of the viewport (40% past / 60% future). */
export function nowAnchoredCenter(now: number, zoom: ZoomLevel): number {
  return now + 0.1 * ZOOM_DAYS[zoom] * DAY;
}

const easeInOutCubic = (t: number): number =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

export function usePanZoom(opts: PanZoomOptions) {
  const { width, minTime, maxTime, onChange } = opts;
  const now = opts.now ?? Date.now();
  const [zoom, setZoom] = useState<ZoomLevel>(opts.initialZoom ?? "quarter");
  const [centerTime, setCenterTime] = useState<number>(
    opts.initialCenter ?? nowAnchoredCenter(now, opts.initialZoom ?? "quarter")
  );

  const mpp = msPerPx(zoom, width);
  const clamp = useCallback(
    (t: number) => Math.max(minTime, Math.min(maxTime, t)),
    [minTime, maxTime]
  );

  const xOf = useCallback(
    (t: number) => width / 2 + (t - centerTime) / mpp,
    [width, centerTime, mpp]
  );
  const timeAt = useCallback(
    (x: number) => centerTime + (x - width / 2) * mpp,
    [width, centerTime, mpp]
  );

  const animRef = useRef<number | null>(null);
  const cancelAnim = useCallback(() => {
    if (animRef.current != null) cancelAnimationFrame(animRef.current);
    animRef.current = null;
  }, []);

  const panBy = useCallback(
    (dxPx: number) => {
      cancelAnim();
      setCenterTime((c) => clamp(c + dxPx * mpp));
    },
    [mpp, clamp, cancelAnim]
  );

  const setZoomLevel = useCallback(
    (next: ZoomLevel, anchorX?: number) => {
      cancelAnim();
      const ax = anchorX ?? width / 2;
      setCenterTime((c) => {
        const oldMpp = msPerPx(zoom, width);
        const newMpp = msPerPx(next, width);
        const tAtAnchor = c + (ax - width / 2) * oldMpp;
        return clamp(tAtAnchor - (ax - width / 2) * newMpp);
      });
      setZoom(next);
    },
    [zoom, width, clamp, cancelAnim]
  );

  const zoomStep = useCallback(
    (dir: 1 | -1, anchorX?: number) => {
      const idx = ZOOM_ORDER.indexOf(zoom) + dir;
      const next = ZOOM_ORDER[Math.max(0, Math.min(ZOOM_ORDER.length - 1, idx))];
      if (next !== zoom) setZoomLevel(next, anchorX);
    },
    [zoom, setZoomLevel]
  );

  const animateTo = useCallback(
    (target: number, duration = 350) => {
      cancelAnim();
      const from = centerTime;
      const to = clamp(target);
      const t0 = performance.now();
      const tick = (t: number) => {
        const k = Math.min(1, (t - t0) / duration);
        setCenterTime(from + (to - from) * easeInOutCubic(k));
        if (k < 1) animRef.current = requestAnimationFrame(tick);
        else animRef.current = null;
      };
      animRef.current = requestAnimationFrame(tick);
    },
    [centerTime, clamp, cancelAnim]
  );

  const backToNow = useCallback(
    () => animateTo(nowAnchoredCenter(now, zoom)),
    [animateTo, now, zoom]
  );

  /** Show the pill once now has drifted >15% of the viewport off its anchor. */
  const isAwayFromNow = useMemo(
    () => Math.abs(xOf(now) - width * 0.4) > width * 0.15,
    [xOf, now, width]
  );

  useEffect(() => {
    onChange?.(centerTime, zoom);
  }, [centerTime, zoom, onChange]);

  useEffect(() => cancelAnim, [cancelAnim]);

  return {
    centerTime,
    zoom,
    mpp,
    xOf,
    timeAt,
    panBy,
    setZoomLevel,
    zoomStep,
    animateTo,
    backToNow,
    isAwayFromNow,
    cancelAnim,
  };
}

export type PanZoom = ReturnType<typeof usePanZoom>;
