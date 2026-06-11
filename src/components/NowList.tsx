import type { HorizonProject } from "../types";
import { HEALTH_LABELS, STATUS_LABELS } from "../types";
import { displayProgress } from "../lib/progress";
import { fmtFuzzy, fmtShort, parseISODate } from "../lib/time";

interface NowListProps {
  projects: HorizonProject[];
  now: number;
  onSelect: (p: HorizonProject) => void;
}

function Card({ p, onSelect }: { p: HorizonProject; onSelect: (p: HorizonProject) => void }) {
  const pct = Math.round(displayProgress(p) * 100);
  return (
    <button type="button" className={`hz-card hz-card--${p.status}`} onClick={() => onSelect(p)}>
      <div className="hz-card-top">
        <span className="hz-card-name">
          {p.icon ? `${p.icon} ` : ""}
          {p.name}
        </span>
        <span className="hz-mono">{pct}%</span>
      </div>
      <div className="hz-card-bar">
        <div className="hz-card-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="hz-card-meta">
        <span className={`hz-chip hz-chip--status-${p.status}`}>{STATUS_LABELS[p.status]}</span>
        {p.health && p.status === "in_progress" && (
          <span className={`hz-chip hz-chip--health-${p.health}`}>{HEALTH_LABELS[p.health]}</span>
        )}
        {p.targetDate && (
          <span className="hz-mono hz-dim">
            {p.status === "done"
              ? `Shipped ${fmtShort(parseISODate(p.targetDate))}`
              : fmtFuzzy(parseISODate(p.targetDate))}
          </span>
        )}
      </div>
    </button>
  );
}

/** Below 768px: a vertical now-centered list instead of a cramped timeline. */
export function NowList({ projects, now, onSelect }: NowListProps) {
  const dated = projects.filter((p) => p.targetDate);
  const sorted = [...dated].sort(
    (a, b) => parseISODate(a.targetDate!).getTime() - parseISODate(b.targetDate!).getTime()
  );
  const past = sorted.filter((p) => p.status === "done");
  const current = sorted.filter((p) => p.status === "in_progress" || p.status === "paused");
  const future = sorted.filter((p) => p.status === "up_next" || p.status === "exploring");

  return (
    <div className="hz-nowlist">
      {past.length > 0 && (
        <section>
          <h4 className="hz-nowlist-head">Shipped</h4>
          {past.map((p) => (
            <Card key={p.id} p={p} onSelect={onSelect} />
          ))}
        </section>
      )}
      <div className="hz-nowlist-now">
        <span>Today · {fmtShort(now)}</span>
      </div>
      {current.length > 0 && (
        <section>
          <h4 className="hz-nowlist-head">In progress</h4>
          {current.map((p) => (
            <Card key={p.id} p={p} onSelect={onSelect} />
          ))}
        </section>
      )}
      {future.length > 0 && (
        <section>
          <h4 className="hz-nowlist-head">Up next</h4>
          {future.map((p) => (
            <Card key={p.id} p={p} onSelect={onSelect} />
          ))}
        </section>
      )}
    </div>
  );
}
