import type { HorizonProject, HorizonRelease } from "../types";
import {
  WEIGHT_BASIS_LABELS,
  paceLabel,
  releaseProgress,
  releaseStart,
  rollingStats,
} from "../lib/progress";
import { fmtFuzzy, parseISODate } from "../lib/time";

interface ReleaseHeaderProps {
  release?: HorizonRelease;
  projects: HorizonProject[];
  now: number;
}

/**
 * Release mode → name, target date, overall progress bar, count line, pace.
 * Open-ended mode → rolling stats ("3 features shipped this quarter · …").
 */
export function ReleaseHeader({ release, projects, now }: ReleaseHeaderProps) {
  if (!release) {
    const s = rollingStats(projects, now);
    const parts = [
      `${s.shippedThisQuarter} feature${s.shippedThisQuarter === 1 ? "" : "s"} shipped this quarter`,
      `${s.inProgress} in progress`,
      `${s.upNext} up next`,
    ];
    return <div className="hz-release hz-release--open">{parts.join(" · ")}</div>;
  }

  const members = projects.filter((p) => release.projectIds.includes(p.id));
  const rp = releaseProgress(members);
  const pct = Math.round(rp.value * 100);
  const start = releaseStart(release, members);
  const pace =
    release.targetDate && start
      ? paceLabel(rp.value, start, release.targetDate, now)
      : null;
  const paceTone = pace
    ? pace.includes("Behind")
      ? "off"
      : pace.includes("behind")
        ? "risk"
        : "ok"
    : null;

  return (
    <div className="hz-release">
      <div className="hz-release-title">
        <span className="hz-release-name">{release.name}</span>
        {release.targetDate && (
          <span className="hz-release-date hz-mono">
            {fmtFuzzy(parseISODate(release.targetDate))}
          </span>
        )}
        {pace && <span className={`hz-chip hz-chip--${paceTone}`}>{pace}</span>}
      </div>
      <div
        className="hz-release-bar"
        title={`${pct}% — ${WEIGHT_BASIS_LABELS[rp.basis]}`}
        role="progressbar"
        aria-valuenow={pct}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={`${release.name} progress`}
      >
        <div className="hz-release-bar-fill" style={{ width: `${pct}%` }} />
      </div>
      <div className="hz-release-count hz-mono">
        {pct}% · {rp.completed} of {rp.total} features complete
      </div>
    </div>
  );
}
