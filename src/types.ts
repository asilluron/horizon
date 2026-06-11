/**
 * Horizon data contract.
 *
 * Horizon is a presentation surface: it renders pre-computed, read-only data.
 * The host application is responsible for syncing Linear into this shape
 * (see `mapLinearData` in adapters/linear.ts) — server-side, so the Linear
 * API key never reaches the browser.
 */

/** Plain-language status vocabulary. Never display raw Linear status names. */
export type ProjectStatus =
  | "done"
  | "in_progress"
  | "up_next"
  | "exploring"
  | "paused";

export type ProjectHealth = "on_track" | "at_risk" | "off_track";

export type ZoomLevel = "month" | "quarter" | "year";

export type Theme = "light" | "dark" | "auto";

export interface HorizonLead {
  name: string;
  avatarUrl?: string;
}

export interface HorizonMilestone {
  id: string;
  name: string;
  /** ISO date (YYYY-MM-DD) */
  targetDate?: string;
  completed: boolean;
}

export interface HorizonIssueCounts {
  total: number;
  completed: number;
  inProgress: number;
}

/** Issue titles grouped by plain-language state, for the drill-in panel. */
export interface HorizonIssueGroup {
  state: string;
  titles: string[];
}

/** Plain-language issue state vocabulary (mapped from Linear state types). */
export type IssueState = "done" | "in_progress" | "todo";

/**
 * A single issue, for the initiative drill-in view. Timestamps are full ISO
 * datetimes (Linear's `startedAt` / `completedAt`), not bare dates.
 */
export interface HorizonIssue {
  id: string;
  /** Human identifier, e.g. "ARR-1125". */
  identifier: string;
  title: string;
  state: IssueState;
  /** Raw workflow state name (e.g. "QA"); drives the QA bar treatment. */
  stateName?: string;
  /** When work began; missing → not yet started. */
  startedAt?: string;
  /** When work finished; missing → still open. */
  completedAt?: string;
  estimate?: number;
  assignee?: HorizonLead;
  /** Ids of issues that must finish before this one (drawn as arrows). */
  blockedByIds?: string[];
  /** Linear URL; shown only when `showLinearLinks` is enabled. */
  url?: string;
}

export interface HorizonProject {
  id: string;
  name: string;
  description?: string;
  /** ISO date (YYYY-MM-DD). Missing start or target → "Not yet scheduled" tray. */
  startDate?: string;
  targetDate?: string;
  status: ProjectStatus;
  health?: ProjectHealth;
  lead?: HorizonLead;
  /** 0..1 — pre-computed at sync time (Linear-native or scope-weighted). */
  progress: number;
  /** Linear project color; rendered only as a 3px edge stripe, never as fill. */
  color?: string;
  icon?: string;
  initiativeId?: string;
  milestones?: HorizonMilestone[];
  issueCounts?: HorizonIssueCounts;
  issueGroups?: HorizonIssueGroup[];
  /** Full issue list; powers the initiative drill-in view when present. */
  issues?: HorizonIssue[];
  /** Sum of issue estimates; used as the project's weight in release progress. */
  estimateTotal?: number;
  /** Linear URL; shown only when `showLinearLinks` is enabled. */
  url?: string;
}

export interface HorizonInitiative {
  id: string;
  name: string;
  description?: string;
  sortOrder?: number;
}

/**
 * A release is Horizon's own derived concept: a named set of projects plus an
 * optional target date. Absent → the view runs in open-ended mode.
 */
export interface HorizonRelease {
  name: string;
  /** ISO date. Optional — a release can be scoped without a date. */
  targetDate?: string;
  /** ISO date the release effort began; defaults to earliest member start. */
  startDate?: string;
  projectIds: string[];
}

export interface HorizonData {
  initiatives: HorizonInitiative[];
  projects: HorizonProject[];
  release?: HorizonRelease;
  /** ISO timestamp of the last successful sync; drives the staleness chip. */
  lastSyncedAt?: string;
}

/** Plain-language labels for status and health. */
export const STATUS_LABELS: Record<ProjectStatus, string> = {
  done: "Done",
  in_progress: "In progress",
  up_next: "Up next",
  exploring: "Exploring",
  paused: "Paused",
};

export const HEALTH_LABELS: Record<ProjectHealth, string> = {
  on_track: "On track",
  at_risk: "At risk",
  off_track: "Off track",
};

export const ISSUE_STATE_LABELS: Record<IssueState, string> = {
  done: "Done",
  in_progress: "In progress",
  todo: "Not started",
};
