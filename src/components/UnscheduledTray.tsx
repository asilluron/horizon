import type { HorizonProject } from "../types";
import { STATUS_LABELS } from "../types";

interface UnscheduledTrayProps {
  projects: HorizonProject[];
  hasScheduled: boolean;
  onSelect: (p: HorizonProject) => void;
}

/**
 * "Not yet scheduled" tray — undated projects are visible, but honest about
 * being undated, rather than guessed onto the timeline.
 */
export function UnscheduledTray({ projects, hasScheduled, onSelect }: UnscheduledTrayProps) {
  if (projects.length === 0) return null;
  return (
    <details className="hz-tray" open={!hasScheduled}>
      <summary>
        Not yet scheduled <span className="hz-mono">({projects.length})</span>
      </summary>
      {!hasScheduled && (
        <p className="hz-tray-hint">
          Projects appear on the timeline once they have start and target dates in Linear.
        </p>
      )}
      <ul>
        {projects.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => onSelect(p)}>
              <span className="hz-tray-name">
                {p.icon ? `${p.icon} ` : ""}
                {p.name}
              </span>
              <span className={`hz-chip hz-chip--status-${p.status}`}>
                {STATUS_LABELS[p.status]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </details>
  );
}
