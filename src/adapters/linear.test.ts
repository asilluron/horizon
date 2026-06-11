import { describe, expect, it } from "vitest";
import { mapLinearData, mapLinearProject } from "./linear";
import type { RawLinearProject } from "./linear";

const raw = (o: Partial<RawLinearProject> & Pick<RawLinearProject, "id">): RawLinearProject => ({
  name: o.id,
  ...o,
});

describe("mapLinearProject", () => {
  it("maps Linear status types to plain-language vocabulary", () => {
    expect(mapLinearProject(raw({ id: "a", statusType: "completed" }))?.status).toBe("done");
    expect(mapLinearProject(raw({ id: "a", statusType: "started" }))?.status).toBe("in_progress");
    expect(mapLinearProject(raw({ id: "a", statusType: "planned" }))?.status).toBe("up_next");
    expect(mapLinearProject(raw({ id: "a", statusType: "backlog" }))?.status).toBe("exploring");
    expect(mapLinearProject(raw({ id: "a", statusType: "paused" }))?.status).toBe("paused");
  });

  it("excludes canceled projects", () => {
    expect(mapLinearProject(raw({ id: "a", statusType: "canceled" }))).toBeNull();
  });

  it("maps health and milestone completion", () => {
    const p = mapLinearProject(
      raw({
        id: "a",
        statusType: "started",
        health: "atRisk",
        milestones: [
          { id: "m1", name: "Alpha", targetDate: "2026-05-01", completedAt: "2026-05-02" },
          { id: "m2", name: "Beta", targetDate: "2026-07-01", completedAt: null },
        ],
      })
    )!;
    expect(p.health).toBe("at_risk");
    expect(p.milestones).toEqual([
      { id: "m1", name: "Alpha", targetDate: "2026-05-01", completed: true },
      { id: "m2", name: "Beta", targetDate: "2026-07-01", completed: false },
    ]);
  });

  it("maps issues with state, timestamps, and inverted blocks relations", () => {
    const p = mapLinearProject(
      raw({
        id: "a",
        statusType: "started",
        issues: [
          {
            id: "x1",
            identifier: "ARR-1",
            title: "Schema",
            stateType: "completed",
            startedAt: "2026-06-10T15:25:00.000Z",
            completedAt: "2026-06-10T18:24:00.000Z",
            relations: [{ type: "blocks", relatedIssueId: "x2" }],
          },
          {
            id: "x2",
            identifier: "ARR-2",
            title: "API",
            stateType: "started",
            stateName: "QA",
            startedAt: "2026-06-10T18:30:00.000Z",
            relations: [{ type: "related", relatedIssueId: "x1" }],
          },
          { id: "x3", identifier: "ARR-3", title: "Queued", stateType: "backlog" },
          { id: "x4", identifier: "ARR-4", title: "Dropped", stateType: "canceled" },
        ],
      })
    )!;
    expect(p.issues?.map((i) => i.id)).toEqual(["x1", "x2", "x3"]); // canceled excluded
    expect(p.issues?.[0].state).toBe("done");
    expect(p.issues?.[1].state).toBe("in_progress");
    expect(p.issues?.[1].stateName).toBe("QA");
    expect(p.issues?.[1].blockedByIds).toEqual(["x1"]); // "blocks" inverted, "related" ignored
    expect(p.issues?.[2].state).toBe("todo");
    expect(p.issues?.[2].startedAt).toBeUndefined();
  });
});

describe("mapLinearData release derivation", () => {
  const initiatives = [{ id: "i1", name: "Product Launch 2.0" }];
  const projects = [
    raw({ id: "a", statusType: "started", initiativeId: "i1", labels: ["release:2.0"] }),
    raw({ id: "b", statusType: "planned", initiativeId: "i1" }),
    raw({ id: "c", statusType: "started", labels: ["release:2.0"] }),
    raw({ id: "d", statusType: "canceled", initiativeId: "i1" }),
  ];

  it("derives the release from an initiative", () => {
    const data = mapLinearData(initiatives, projects, {
      release: { name: "Product Launch 2.0", initiativeId: "i1", targetDate: "2026-09-01" },
    });
    expect(data.release?.projectIds.sort()).toEqual(["a", "b"]); // canceled d dropped
  });

  it("derives the release from a label", () => {
    const data = mapLinearData(initiatives, projects, {
      release: { name: "2.0", label: "release:2.0" },
    });
    expect(data.release?.projectIds.sort()).toEqual(["a", "c"]);
  });

  it("derives the release from a manual set", () => {
    const data = mapLinearData(initiatives, projects, {
      release: { name: "Manual", projectIds: ["b", "c", "missing"] },
    });
    expect(data.release?.projectIds.sort()).toEqual(["b", "c"]);
  });

  it("omits the release for open-ended mode", () => {
    const data = mapLinearData(initiatives, projects);
    expect(data.release).toBeUndefined();
    expect(data.projects).toHaveLength(3);
  });
});
