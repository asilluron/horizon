// Component
export { HorizonRoadmap } from "./components/HorizonRoadmap";
export type { HorizonRoadmapProps } from "./components/HorizonRoadmap";

// Data contract
export type {
  HorizonData,
  HorizonInitiative,
  HorizonIssue,
  HorizonIssueCounts,
  HorizonIssueGroup,
  HorizonLead,
  HorizonMilestone,
  HorizonProject,
  HorizonRelease,
  IssueState,
  ProjectHealth,
  ProjectStatus,
  Theme,
  ZoomLevel,
} from "./types";
export { HEALTH_LABELS, ISSUE_STATE_LABELS, STATUS_LABELS } from "./types";

// Linear adapter (run server-side at sync time)
export {
  mapLinearData,
  mapLinearProject,
} from "./adapters/linear";
export type {
  MapLinearOptions,
  RawLinearInitiative,
  RawLinearIssue,
  RawLinearProject,
} from "./adapters/linear";

// Progress + status semantics (useful for host-side computation and tests)
export {
  WEIGHT_BASIS_LABELS,
  displayProgress,
  issueSummary,
  paceLabel,
  releaseProgress,
  releaseStart,
  rollingStats,
} from "./lib/progress";
export type { Pace, ReleaseProgress, WeightBasis } from "./lib/progress";
export { mapLinearHealth, mapLinearStatusType } from "./lib/status";

// Design tokens
export { palette } from "./tokens";
