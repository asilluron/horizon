import type { HorizonProject } from "../types";
import { HEALTH_LABELS, STATUS_LABELS } from "../types";
import { displayProgress, issueSummary } from "../lib/progress";
import { fmtShort, parseISODate } from "../lib/time";

interface DrillInPanelProps {
  project: HorizonProject;
  detailMode: boolean;
  showLinearLinks: boolean;
  onClose: () => void;
}

function ProgressRing({ value }: { value: number }) {
  const r = 22;
  const c = 2 * Math.PI * r;
  const pct = Math.round(value * 100);
  return (
    <svg className="hz-ring" width={56} height={56} viewBox="0 0 56 56" role="img" aria-label={`${pct}% complete`}>
      <circle className="hz-ring-track" cx={28} cy={28} r={r} />
      <circle
        className="hz-ring-value"
        cx={28}
        cy={28}
        r={r}
        strokeDasharray={`${c * value} ${c}`}
        transform="rotate(-90 28 28)"
      />
      <text x={28} y={32} textAnchor="middle" className="hz-mono">
        {pct}%
      </text>
    </svg>
  );
}

/** Side panel (not a modal) — the timeline stays visible and pannable. */
export function DrillInPanel({ project: p, detailMode, showLinearLinks, onClose }: DrillInPanelProps) {
  const dates =
    p.startDate && p.targetDate
      ? `${fmtShort(parseISODate(p.startDate))} – ${fmtShort(parseISODate(p.targetDate))}`
      : "Not yet scheduled";
  const summary = issueSummary(p);

  return (
    <aside className="hz-panel" aria-label={`${p.name} details`}>
      <header className="hz-panel-head">
        <h3>{p.icon ? `${p.icon} ` : ""}{p.name}</h3>
        <button type="button" className="hz-panel-close" onClick={onClose} aria-label="Close panel">
          ×
        </button>
      </header>
      <div className="hz-panel-chips">
        <span className={`hz-chip hz-chip--status-${p.status}`}>{STATUS_LABELS[p.status]}</span>
        {p.health && (
          <span className={`hz-chip hz-chip--health-${p.health}`}>{HEALTH_LABELS[p.health]}</span>
        )}
      </div>
      <div className="hz-panel-row">
        <ProgressRing value={displayProgress(p)} />
        <div>
          <div className="hz-panel-dates hz-mono">{dates}</div>
          {p.lead && <div className="hz-panel-lead">Lead: {p.lead.name}</div>}
          {summary && <div className="hz-panel-summary">{summary}</div>}
        </div>
      </div>
      {p.description && <p className="hz-panel-desc">{p.description}</p>}
      {p.milestones && p.milestones.length > 0 && (
        <section>
          <h4>Milestones</h4>
          <ul className="hz-panel-milestones">
            {p.milestones.map((m) => (
              <li key={m.id} className={m.completed ? "is-done" : ""}>
                <span aria-hidden="true">{m.completed ? "✓" : "◇"}</span> {m.name}
                {m.targetDate && (
                  <span className="hz-mono hz-dim"> · {fmtShort(parseISODate(m.targetDate))}</span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}
      {detailMode && p.issueGroups && p.issueGroups.length > 0 && (
        <details className="hz-panel-inside">
          <summary>What&rsquo;s inside</summary>
          {p.issueGroups.map((g) => (
            <div key={g.state}>
              <h5>{g.state}</h5>
              <ul>
                {g.titles.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            </div>
          ))}
        </details>
      )}
      {showLinearLinks && p.url && (
        <a className="hz-panel-link" href={p.url} target="_blank" rel="noreferrer">
          View in Linear ↗
        </a>
      )}
    </aside>
  );
}
