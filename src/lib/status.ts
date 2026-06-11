import type { ProjectHealth, ProjectStatus } from "../types";

/**
 * Map Linear's project status *type* to Horizon's plain-language vocabulary.
 * Linear types: backlog | planned | started | paused | completed | canceled.
 * Canceled projects return null and should be excluded from the roadmap.
 */
export function mapLinearStatusType(type: string): ProjectStatus | null {
  switch (type) {
    case "completed":
      return "done";
    case "started":
      return "in_progress";
    case "planned":
      return "up_next";
    case "backlog":
      return "exploring";
    case "paused":
      return "paused";
    case "canceled":
    case "cancelled":
      return null;
    default:
      return "exploring";
  }
}

/** Map Linear project health to Horizon health. */
export function mapLinearHealth(health?: string): ProjectHealth | undefined {
  switch (health) {
    case "onTrack":
      return "on_track";
    case "atRisk":
      return "at_risk";
    case "offTrack":
      return "off_track";
    default:
      return undefined;
  }
}
