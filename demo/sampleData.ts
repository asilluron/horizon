import type { HorizonData, HorizonIssue, HorizonProject } from "../src";

/** ISO date offset from today by n days. */
function d(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

/** Full ISO datetime offset from today by n days at the given hour. */
function dt(offsetDays: number, hour = 10): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  date.setHours(hour, 15, 0, 0);
  return date.toISOString();
}

function p(o: Partial<HorizonProject> & Pick<HorizonProject, "id" | "name" | "status" | "progress">): HorizonProject {
  return { ...o } as HorizonProject;
}

const initiatives = [
  { id: "i1", name: "Customer Experience", sortOrder: 1 },
  { id: "i2", name: "Platform", sortOrder: 2 },
  { id: "i3", name: "Mobile", sortOrder: 3 },
];

/** Demo Linear URLs so drill-in rows are clickable when showLinearLinks is on. */
const withUrls = (issues: HorizonIssue[]): HorizonIssue[] =>
  issues.map((i) => ({ ...i, url: `https://linear.app/example/issue/${i.identifier}` }));

/** Issue-level detail for the initiative drill-in view (chains modeled on a
 *  real Linear epic: schema → API → UI → tests, with blocking relations). */
const reportingIssues: HorizonIssue[] = [
  { id: "r1", identifier: "RPT-101", title: "Reporting DB migration + RLS + regen types", state: "done",
    startedAt: dt(-50, 9), completedAt: dt(-46, 17), estimate: 3 },
  { id: "r2", identifier: "RPT-102", title: "Canonical report field schema constants", state: "done",
    startedAt: dt(-48, 10), completedAt: dt(-45, 15), estimate: 2 },
  { id: "r3", identifier: "RPT-103", title: "Aggregate query API", state: "done",
    startedAt: dt(-44, 9), completedAt: dt(-36, 16), estimate: 5, blockedByIds: ["r1"] },
  { id: "r4", identifier: "RPT-104", title: "Saved report model + CRUD endpoints", state: "done",
    startedAt: dt(-40, 11), completedAt: dt(-31, 14), estimate: 3, blockedByIds: ["r1", "r2"] },
  { id: "r5", identifier: "RPT-105", title: "Chart library spike + theming", state: "done",
    startedAt: dt(-34, 9), completedAt: dt(-25, 12), estimate: 3 },
  { id: "r6", identifier: "RPT-106", title: "Dashboard layout + saved-report browser UI", state: "in_progress",
    startedAt: dt(-22, 10), estimate: 5, blockedByIds: ["r4", "r5"] },
  { id: "r7", identifier: "RPT-107", title: "CSV export worker", state: "in_progress",
    stateName: "QA", startedAt: dt(-12, 13), estimate: 3, blockedByIds: ["r3"] },
  { id: "r8", identifier: "RPT-108", title: "Scheduled email reports", state: "in_progress",
    startedAt: dt(-6, 9), estimate: 3, blockedByIds: ["r4"] },
  { id: "r9", identifier: "RPT-109", title: "PDF export", state: "todo", estimate: 2, blockedByIds: ["r7"] },
  { id: "r10", identifier: "RPT-110", title: "Embedded report links", state: "todo", estimate: 2, blockedByIds: ["r6"] },
];

const syncIssues: HorizonIssue[] = [
  { id: "s1", identifier: "PLT-201", title: "Realtime protocol spec", state: "done",
    startedAt: dt(-65, 9), completedAt: dt(-52, 16), estimate: 5 },
  { id: "s2", identifier: "PLT-202", title: "WebSocket gateway service", state: "done",
    startedAt: dt(-50, 10), completedAt: dt(-38, 15), estimate: 5, blockedByIds: ["s1"] },
  { id: "s3", identifier: "PLT-203", title: "Op-log storage + compaction", state: "done",
    startedAt: dt(-46, 9), completedAt: dt(-33, 17), estimate: 5, blockedByIds: ["s1"] },
  { id: "s4", identifier: "PLT-204", title: "Conflict resolution (CRDT merge)", state: "in_progress",
    startedAt: dt(-30, 10), estimate: 8, blockedByIds: ["s2", "s3"] },
  { id: "s5", identifier: "PLT-205", title: "Client SDK reconnection + backoff", state: "in_progress",
    startedAt: dt(-18, 11), estimate: 3, blockedByIds: ["s2"] },
  { id: "s6", identifier: "PLT-206", title: "Load test: 50k concurrent connections", state: "todo",
    estimate: 3, blockedByIds: ["s4", "s5"] },
];

const analyticsIssues: HorizonIssue[] = [
  { id: "a1", identifier: "RPT-120", title: "Workspace analytics event taxonomy", state: "todo", estimate: 2 },
  { id: "a2", identifier: "RPT-121", title: "Ingestion pipeline", state: "todo", estimate: 5, blockedByIds: ["a1"] },
  { id: "a3", identifier: "RPT-122", title: "Workspace analytics dashboard", state: "todo", estimate: 5, blockedByIds: ["a2"] },
];

const projects: HorizonProject[] = [
  // Past — the credibility layer
  p({ id: "p1", name: "Onboarding revamp", status: "done", progress: 1, initiativeId: "i1",
      startDate: d(-210), targetDate: d(-130), color: "#5e6ad2", health: "on_track",
      lead: { name: "Mira Chen" }, issueCounts: { total: 31, completed: 31, inProgress: 0 }, estimateTotal: 64 }),
  p({ id: "p2", name: "Billing engine v2", status: "done", progress: 1, initiativeId: "i2",
      startDate: d(-260), targetDate: d(-95), color: "#26b5ce",
      lead: { name: "Tomás Rivera" }, issueCounts: { total: 48, completed: 48, inProgress: 0 }, estimateTotal: 120 }),
  p({ id: "p3", name: "SSO & SCIM", status: "done", progress: 1, initiativeId: "i2",
      startDate: d(-120), targetDate: d(-40), color: "#26b5ce",
      issueCounts: { total: 18, completed: 18, inProgress: 0 }, estimateTotal: 40 }),
  p({ id: "p4", name: "Push notifications", status: "done", progress: 1, initiativeId: "i3",
      startDate: d(-150), targetDate: d(-20), color: "#f2c94c",
      issueCounts: { total: 22, completed: 22, inProgress: 0 }, estimateTotal: 36 }),

  // Present — filling
  p({ id: "p5", name: "Reporting dashboard", status: "in_progress", progress: 0.64, initiativeId: "i1",
      startDate: d(-55), targetDate: d(35), color: "#5e6ad2", health: "on_track", icon: "📊",
      lead: { name: "Mira Chen" },
      description: "A self-serve reporting surface so customers can answer their own usage questions.",
      issueCounts: { total: 22, completed: 14, inProgress: 3 }, estimateTotal: 55,
      milestones: [
        { id: "m1", name: "Data layer", targetDate: d(-25), completed: true },
        { id: "m2", name: "Chart library", targetDate: d(-5), completed: true },
        { id: "m3", name: "Exports", targetDate: d(20), completed: false },
      ],
      issueGroups: [
        { state: "Done", titles: ["Aggregate query API", "Saved report model", "Chart theming"] },
        { state: "In progress", titles: ["CSV export", "Scheduled email reports"] },
        { state: "Up next", titles: ["PDF export", "Embedded report links"] },
      ],
      issues: withUrls(reportingIssues),
      url: "https://linear.app/example/project/reporting" }),
  p({ id: "p6", name: "Realtime sync core", status: "in_progress", progress: 0.41, initiativeId: "i2",
      startDate: d(-70), targetDate: d(60), color: "#26b5ce", health: "at_risk",
      lead: { name: "Tomás Rivera" },
      issueCounts: { total: 35, completed: 13, inProgress: 6 }, estimateTotal: 90,
      issues: withUrls(syncIssues),
      milestones: [
        { id: "m4", name: "Protocol spec", targetDate: d(-30), completed: true },
        { id: "m5", name: "Conflict resolution", targetDate: d(-3), completed: false },
      ] }),
  p({ id: "p7", name: "Offline mode", status: "in_progress", progress: 0.12, initiativeId: "i3",
      startDate: d(-20), targetDate: d(80), color: "#f2c94c", health: "on_track",
      lead: { name: "Ana Duarte" },
      issueCounts: { total: 19, completed: 2, inProgress: 4 }, estimateTotal: 48 }),
  p({ id: "p8", name: "Design system 2.0", status: "in_progress", progress: 0, // started sliver
      startDate: d(-7), targetDate: d(90), color: "#9b51e0",
      issueCounts: { total: 24, completed: 0, inProgress: 2 }, estimateTotal: 52 }),

  // Future — sketched
  p({ id: "p9", name: "Workspace analytics", status: "up_next", progress: 0, initiativeId: "i1",
      startDate: d(40), targetDate: d(130), color: "#5e6ad2",
      issues: withUrls(analyticsIssues),
      issueCounts: { total: 16, completed: 0, inProgress: 0 }, estimateTotal: 44 }),
  p({ id: "p10", name: "Audit log & compliance", status: "up_next", progress: 0, initiativeId: "i2",
      startDate: d(65), targetDate: d(150), color: "#26b5ce",
      issueCounts: { total: 12, completed: 0, inProgress: 0 }, estimateTotal: 30 }),
  p({ id: "p11", name: "Tablet app", status: "up_next", progress: 0, initiativeId: "i3",
      startDate: d(85), targetDate: d(200), color: "#f2c94c",
      issueCounts: { total: 28, completed: 0, inProgress: 0 }, estimateTotal: 70 }),
  p({ id: "p12", name: "Marketplace integrations", status: "paused", progress: 0.3, initiativeId: "i2",
      startDate: d(-40), targetDate: d(50), color: "#26b5ce", health: "off_track",
      issueCounts: { total: 20, completed: 6, inProgress: 0 }, estimateTotal: 46 }),

  // Not yet scheduled
  p({ id: "p13", name: "AI assist", status: "exploring", progress: 0,
      issueCounts: { total: 4, completed: 0, inProgress: 0 } }),
  p({ id: "p14", name: "Public API v3", status: "exploring", progress: 0, initiativeId: "i2" }),
];

export const releaseData: HorizonData = {
  initiatives,
  projects,
  release: {
    name: "Product Launch 2.0",
    targetDate: d(95),
    startDate: d(-70),
    projectIds: ["p5", "p6", "p7", "p8", "p9", "p10"],
  },
  lastSyncedAt: new Date(Date.now() - 7 * 60_000).toISOString(),
};

export const openEndedData: HorizonData = {
  initiatives,
  projects,
  lastSyncedAt: new Date(Date.now() - 43 * 60_000).toISOString(),
};
