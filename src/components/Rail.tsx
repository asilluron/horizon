import type { TimelineLayout } from "../lib/layout";
import { laneProgress } from "../lib/layout";
import { AXIS_HEIGHT } from "../tokens";

interface RailProps {
  layout: TimelineLayout;
}

/** Frozen 220px left rail: initiative name + per-lane mini progress meter. */
export function Rail({ layout }: RailProps) {
  return (
    <div className="hz-rail" style={{ paddingTop: AXIS_HEIGHT }}>
      {layout.groups.map((g) => {
        const pct = Math.round(laneProgress(g) * 100);
        return (
          <div
            key={g.initiative?.id ?? "none"}
            className="hz-rail-lane"
            style={{ height: g.height }}
          >
            <div className="hz-rail-name">{g.initiative?.name ?? "Other work"}</div>
            <div className="hz-rail-meta">
              <div
                className="hz-rail-meter"
                role="img"
                aria-label={`${pct}% average progress`}
              >
                <div className="hz-rail-meter-fill" style={{ width: `${pct}%` }} />
              </div>
              <span className="hz-mono">{pct}%</span>
            </div>
          </div>
        );
      })}
    </div>
  );
}
