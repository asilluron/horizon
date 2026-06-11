import type { HorizonInitiative } from "../types";
import type { TimelineLayout } from "../lib/layout";
import { laneProgress } from "../lib/layout";
import { AXIS_HEIGHT } from "../tokens";

interface RailProps {
  layout: TimelineLayout;
  /** When set, initiative names become clickable and open the drill-in view. */
  onOpenInitiative?: (initiative: HorizonInitiative) => void;
}

/** Frozen 220px left rail: initiative name + per-lane mini progress meter. */
export function Rail({ layout, onOpenInitiative }: RailProps) {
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
            {g.initiative && onOpenInitiative ? (
              <button
                type="button"
                className="hz-rail-name hz-rail-name--link"
                onClick={() => onOpenInitiative(g.initiative!)}
                title={`Open ${g.initiative.name} issue breakdown`}
              >
                {g.initiative.name}
              </button>
            ) : (
              <div className="hz-rail-name">{g.initiative?.name ?? "Other work"}</div>
            )}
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
