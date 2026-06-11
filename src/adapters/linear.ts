import type {
  HorizonData,
  HorizonInitiative,
  HorizonMilestone,
  HorizonProject,
  HorizonRelease,
} from "../types";
import { mapLinearHealth, mapLinearStatusType } from "../lib/status";

/**
 * Raw Linear shapes — plain JSON as returned by the Linear GraphQL API or
 * `@linear/sdk`. Horizon takes these as inputs only; it has no dependency on
 * the SDK itself. Run this mapping server-side at sync time.
 */
export interface RawLinearProject {
  id: string;
  name: string;
  description?: string;
  startDate?: string | null;
  targetDate?: string | null;
  /** Linear ProjectStatus type: backlog|planned|started|paused|completed|canceled */
  statusType?: string;
  health?: string;
  progress?: number;
  color?: string;
  icon?: string;
  url?: string;
  lead?: { name: string; avatarUrl?: string } | null;
  initiativeId?: string | null;
  labels?: string[];
  milestones?: {
    id: string;
    name: string;
    targetDate?: string | null;
    completedAt?: string | null;
  }[];
  issueCounts?: { total: number; completed: number; inProgress: number };
  issueGroups?: { state: string; titles: string[] }[];
  estimateTotal?: number;
}

export interface RawLinearInitiative {
  id: string;
  name: string;
  description?: string;
  sortOrder?: number;
}

export interface MapLinearOptions {
  /**
   * Release definition, in order of preference:
   * - { initiativeId } — an Initiative *is* the release
   * - { label } — a project label (e.g. "release:2.0") selects the set
   * - { projectIds } — manual multi-select
   * Omit for open-ended mode.
   */
  release?: {
    name: string;
    targetDate?: string;
    startDate?: string;
    initiativeId?: string;
    label?: string;
    projectIds?: string[];
  };
  lastSyncedAt?: string;
}

function mapMilestones(raw: RawLinearProject): HorizonMilestone[] | undefined {
  if (!raw.milestones?.length) return undefined;
  return raw.milestones.map((m) => ({
    id: m.id,
    name: m.name,
    targetDate: m.targetDate ?? undefined,
    completed: Boolean(m.completedAt),
  }));
}

export function mapLinearProject(raw: RawLinearProject): HorizonProject | null {
  const status = mapLinearStatusType(raw.statusType ?? "backlog");
  if (status === null) return null; // canceled → excluded
  return {
    id: raw.id,
    name: raw.name,
    description: raw.description,
    startDate: raw.startDate ?? undefined,
    targetDate: raw.targetDate ?? undefined,
    status,
    health: mapLinearHealth(raw.health),
    lead: raw.lead ?? undefined,
    progress: raw.progress ?? 0,
    color: raw.color,
    icon: raw.icon,
    initiativeId: raw.initiativeId ?? undefined,
    milestones: mapMilestones(raw),
    issueCounts: raw.issueCounts,
    issueGroups: raw.issueGroups,
    estimateTotal: raw.estimateTotal,
    url: raw.url,
  };
}

export function mapLinearData(
  rawInitiatives: RawLinearInitiative[],
  rawProjects: RawLinearProject[],
  options: MapLinearOptions = {}
): HorizonData {
  const initiatives: HorizonInitiative[] = rawInitiatives.map((i) => ({
    id: i.id,
    name: i.name,
    description: i.description,
    sortOrder: i.sortOrder,
  }));

  const projects = rawProjects
    .map(mapLinearProject)
    .filter((p): p is HorizonProject => p !== null);

  let release: HorizonRelease | undefined;
  const r = options.release;
  if (r) {
    let projectIds: string[];
    if (r.initiativeId) {
      const target = r.initiativeId;
      projectIds = rawProjects
        .filter((p) => p.initiativeId === target)
        .map((p) => p.id);
    } else if (r.label) {
      const label = r.label;
      projectIds = rawProjects
        .filter((p) => p.labels?.includes(label))
        .map((p) => p.id);
    } else {
      projectIds = r.projectIds ?? [];
    }
    release = {
      name: r.name,
      targetDate: r.targetDate,
      startDate: r.startDate,
      projectIds: projectIds.filter((id) => projects.some((p) => p.id === id)),
    };
  }

  return { initiatives, projects, release, lastSyncedAt: options.lastSyncedAt };
}
