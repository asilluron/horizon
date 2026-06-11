import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import type { HorizonData, HorizonInitiative, HorizonProject, Theme, ZoomLevel } from "../types";
import { computeLayout } from "../lib/layout";
import { fmtAgo, isStale } from "../lib/time";
import { usePanZoom } from "../hooks/usePanZoom";
import { laneHeight } from "../tokens";
import { Rail } from "./Rail";
import { Timeline } from "./Timeline";
import { ReleaseHeader } from "./ReleaseHeader";
import { DrillInPanel } from "./DrillInPanel";
import { InitiativeView } from "./InitiativeView";
import { UnscheduledTray } from "./UnscheduledTray";
import { NowList } from "./NowList";

export interface HorizonRoadmapProps {
  data: HorizonData;
  /** Show the skeleton timeline (ghost bars + Now beam). */
  loading?: boolean;
  defaultZoom?: ZoomLevel;
  /** Denser team view: milestone diamonds, issue lists. Off by default. */
  defaultDetailMode?: boolean;
  defaultShowOtherWork?: boolean;
  defaultShowTray?: boolean;
  theme?: Theme;
  /** Restrict to these initiative ids (undefined → all). */
  initiativeIds?: string[];
  /** Show "View in Linear" links (authenticated internal users only). */
  showLinearLinks?: boolean;
  /**
   * Encode view state in the page URL: center timestamp + zoom (?hzt=…&hzz=…)
   * and open drill-ins (?hzp=…&hzi=…). Drill-ins push history entries, so the
   * browser Back button closes them instead of leaving the page.
   */
  syncUrl?: boolean;
  /** Override "today" — useful for demos and tests. */
  now?: Date | number;
  height?: number | string;
  className?: string;
}

const LANE_GAP = 8;
const MOBILE_BREAKPOINT = 768;

function useResolvedTheme(theme: Theme): "light" | "dark" {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    if (theme !== "auto" || typeof window === "undefined") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    setDark(mq.matches);
    const fn = (e: MediaQueryListEvent) => setDark(e.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, [theme]);
  return theme === "auto" ? (dark ? "dark" : "light") : theme;
}

function readUrlState(): { t?: number; z?: ZoomLevel; p?: string; i?: string } {
  if (typeof window === "undefined") return {};
  const sp = new URLSearchParams(window.location.search);
  const t = Number(sp.get("hzt"));
  const z = sp.get("hzz") as ZoomLevel | null;
  return {
    t: Number.isFinite(t) && t > 0 ? t : undefined,
    z: z === "month" || z === "quarter" || z === "year" ? z : undefined,
    p: sp.get("hzp") ?? undefined,
    i: sp.get("hzi") ?? undefined,
  };
}

export function HorizonRoadmap(props: HorizonRoadmapProps) {
  const { data, syncUrl = false, showLinearLinks = false } = props;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const now = useMemo(
    () => (props.now instanceof Date ? props.now.getTime() : props.now ?? Date.now()),
    [props.now]
  );

  const [detailMode, setDetailMode] = useState(props.defaultDetailMode ?? false);
  const [showOtherWork, setShowOtherWork] = useState(props.defaultShowOtherWork ?? true);
  const [showTray, setShowTray] = useState(props.defaultShowTray ?? true);
  const [theme, setTheme] = useState<Theme>(props.theme ?? "light");
  const resolvedTheme = useResolvedTheme(theme);
  const [selected, setSelected] = useState<HorizonProject | null>(null);
  const [openInitiative, setOpenInitiative] = useState<HorizonInitiative | null>(null);

  // Drill-in navigation. With syncUrl, opening a drill-in pushes a history
  // entry (?hzp=… / ?hzi=…) so the browser Back button pops the drill-in
  // instead of leaving the page; closing in the UI pops that entry back off.
  const writeDrillParam = useCallback(
    (key: "hzp" | "hzi", value: string | null, push: boolean) => {
      if (!syncUrl || typeof window === "undefined") return;
      const url = new URL(window.location.href);
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
      if (push) window.history.pushState({ hzDrill: true }, "", url);
      else window.history.replaceState(window.history.state, "", url);
    },
    [syncUrl]
  );
  const closeDrillIn = useCallback(
    (key: "hzp" | "hzi") => {
      if (key === "hzp") setSelected(null);
      else setOpenInitiative(null);
      if (!syncUrl || typeof window === "undefined") return;
      // Pop the entry we pushed; on a deep link there is none — rewrite in place.
      if (window.history.state?.hzDrill) window.history.back();
      else writeDrillParam(key, null, false);
    },
    [syncUrl, writeDrillParam]
  );
  const openProject = useCallback(
    (p: HorizonProject | null) => {
      if (!p) return closeDrillIn("hzp");
      setSelected(p);
      writeDrillParam("hzp", p.id, true);
    },
    [writeDrillParam, closeDrillIn]
  );
  const openInitiativeView = useCallback(
    (i: HorizonInitiative) => {
      setOpenInitiative(i);
      writeDrillParam("hzi", i.id, true);
    },
    [writeDrillParam]
  );

  // Back/forward: restore drill-in state from the URL. Running on mount and
  // whenever data changes also resolves deep links once data is available.
  useEffect(() => {
    if (!syncUrl || typeof window === "undefined") return;
    const sync = () => {
      const { p, i } = readUrlState();
      setSelected((cur) =>
        p ? (cur?.id === p ? cur : data.projects.find((x) => x.id === p) ?? null) : null
      );
      setOpenInitiative((cur) =>
        i ? (cur?.id === i ? cur : data.initiatives.find((x) => x.id === i) ?? null) : null
      );
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, [syncUrl, data]);

  // Measure the canvas area; below 768px switch to the vertical now-list.
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);
  const [dims, setDims] = useState({ w: 0, h: 0, rootW: 1024 });
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const ro = new ResizeObserver(() => {
      const c = canvasRef.current;
      setDims({
        w: c?.clientWidth ?? 0,
        h: c?.clientHeight ?? 0,
        rootW: root.clientWidth,
      });
    });
    ro.observe(root);
    if (canvasRef.current) ro.observe(canvasRef.current);
    return () => ro.disconnect();
  }, []);
  const isMobile = dims.rootW < MOBILE_BREAKPOINT;

  const urlState = useMemo(readUrlState, []);
  const initialZoom = (syncUrl && urlState.z) || props.defaultZoom || "quarter";

  const [zoomForLayout, setZoomForLayout] = useState<ZoomLevel>(initialZoom);
  const layout = useMemo(
    () =>
      computeLayout(data, {
        laneHeight: laneHeight(zoomForLayout),
        laneGap: LANE_GAP,
        showOtherWork,
        initiativeIds: props.initiativeIds,
      }),
    [data, zoomForLayout, showOtherWork, props.initiativeIds]
  );

  const urlTimer = useRef<ReturnType<typeof setTimeout>>();
  const onPzChange = useCallback(
    (centerTime: number, zoom: ZoomLevel) => {
      setZoomForLayout(zoom);
      if (!syncUrl || typeof window === "undefined") return;
      clearTimeout(urlTimer.current);
      urlTimer.current = setTimeout(() => {
        const url = new URL(window.location.href);
        url.searchParams.set("hzt", String(Math.round(centerTime)));
        url.searchParams.set("hzz", zoom);
        window.history.replaceState(window.history.state, "", url);
      }, 300);
    },
    [syncUrl]
  );

  const pz = usePanZoom({
    width: Math.max(dims.w, 1),
    minTime: layout.minTime,
    maxTime: layout.maxTime,
    initialZoom,
    initialCenter: syncUrl ? urlState.t : undefined,
    now,
    onChange: onPzChange,
  });

  const visibleProjects = useMemo(
    () =>
      props.initiativeIds
        ? data.projects.filter(
            (p) => p.initiativeId != null && props.initiativeIds!.includes(p.initiativeId)
          )
        : data.projects,
    [data.projects, props.initiativeIds]
  );
  const hasScheduled = layout.groups.length > 0;
  const stale = data.lastSyncedAt ? isStale(data.lastSyncedAt, now) : false;

  return (
    <div
      ref={rootRef}
      className={`hz-root ${props.className ?? ""}`}
      data-horizon-theme={resolvedTheme}
      style={{ height: props.height ?? 560 }}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          if (openInitiative) closeDrillIn("hzi");
          else if (selected) closeDrillIn("hzp");
        }
      }}
    >
      <header className="hz-header">
        <ReleaseHeader release={data.release} projects={visibleProjects} now={now} />
        <div className="hz-header-right">
          {data.lastSyncedAt && (
            <span className={`hz-updated hz-mono ${stale ? "hz-updated--stale" : ""}`}>
              {fmtAgo(data.lastSyncedAt, now)}
            </span>
          )}
          {!isMobile && (
            <div className="hz-zoom" role="group" aria-label="Zoom level">
              {(["month", "quarter", "year"] as ZoomLevel[]).map((z) => (
                <button
                  key={z}
                  type="button"
                  aria-pressed={pz.zoom === z}
                  onClick={() => pz.setZoomLevel(z)}
                >
                  {z[0].toUpperCase() + z.slice(1)}
                </button>
              ))}
            </div>
          )}
          <details className="hz-settings">
            <summary aria-label="View settings">⚙</summary>
            <div className="hz-settings-pop">
              <label>
                <input
                  type="checkbox"
                  checked={detailMode}
                  onChange={(e) => setDetailMode(e.target.checked)}
                />
                Show team detail (milestones, task lists)
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={showOtherWork}
                  onChange={(e) => setShowOtherWork(e.target.checked)}
                />
                Show &ldquo;Other work&rdquo; lane
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={showTray}
                  onChange={(e) => setShowTray(e.target.checked)}
                />
                Show &ldquo;Not yet scheduled&rdquo; tray
              </label>
              <label>
                Theme{" "}
                <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                  <option value="auto">Auto</option>
                </select>
              </label>
            </div>
          </details>
        </div>
      </header>
      {isMobile ? (
        <div className="hz-body hz-body--mobile">
          <NowList projects={visibleProjects} now={now} onSelect={openProject} />
        </div>
      ) : (
        <div className="hz-body">
          <Rail layout={layout} onOpenInitiative={openInitiativeView} />
          <div className="hz-canvas" ref={canvasRef}>
            {dims.w > 0 && (
              <Timeline
                width={dims.w}
                height={dims.h}
                layout={layout}
                pz={pz}
                now={now}
                detailMode={detailMode}
                loading={props.loading}
                release={data.release}
                uid={uid}
                selectedId={selected?.id}
                onSelect={openProject}
              />
            )}
            {showTray && !props.loading && (
              <UnscheduledTray
                projects={layout.unscheduled}
                hasScheduled={hasScheduled}
                onSelect={openProject}
              />
            )}
          </div>
        </div>
      )}
      {selected && (
        <DrillInPanel
          project={selected}
          detailMode={detailMode}
          showLinearLinks={showLinearLinks}
          onClose={() => closeDrillIn("hzp")}
        />
      )}
      {openInitiative && (
        <InitiativeView
          data={data}
          initiative={openInitiative}
          now={now}
          showLinearLinks={showLinearLinks}
          onClose={() => closeDrillIn("hzi")}
        />
      )}
    </div>
  );
}
