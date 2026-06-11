import type { HorizonData, HorizonProject } from "../src";

/** ISO date offset from today by n days. */
function d(offsetDays: number): string {
  const date = new Date();
  date.setDate(date.getDate() + offsetDays);
  return date.toISOString().slice(0, 10);
}

function p(o: Partial<HorizonProject> & Pick<HorizonProject, "id" | "name" | "status" | "progress">): HorizonProject {
  return { ...o } as HorizonProject;
}

const initiatives = [
  { id: "i1", name: "Customer Experience", sortOrder: 1 },
  { id: "i2", name: "Platform", sortOrder: 2 },
  { id: "i3", name: "Mobile", sortOrder: 3 },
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
      url: "https://linear.app/example/project/reporting" }),
  p({ id: "p6", name: "Realtime sync core", status: "in_progress", progress: 0.41, initiativeId: "i2",
      startDate: d(-70), targetDate: d(60), color: "#26b5ce", health: "at_risk",
      lead: { name: "Tomás Rivera" },
      issueCounts: { total: 35, completed: 13, inProgress: 6 }, estimateTotal: 90,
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
