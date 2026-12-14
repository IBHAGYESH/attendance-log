import { describe, expect, it } from "vitest";
import { notificationDefinitions, getNotificationDefinition } from "./registry";
import { getSessionMetrics, projectLedger } from "@/domain/ledger";
import type { LedgerEvent, Project, Session } from "@/domain/types";

function makeProject(overrides: Partial<Project> = {}): Project {
  return {
    id: "p1",
    name: "Client work",
    shiftMinutes: 60,
    breakMinutes: 0,
    color: "#6366f1",
    schedule: null,
    archived: false,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function eventsFor(shiftMinutes = 60): LedgerEvent[] {
  return [
    {
      id: "created",
      projectId: "p1",
      type: "PROJECT_CREATED",
      occurredAt: "2026-01-01T00:00:00.000Z",
      recordedAt: "2026-01-01T00:00:00.000Z",
      deviceId: "test",
      payload: { name: "Client work", shiftMinutes, breakMinutes: 0, color: "#6366f1", schedule: null },
      schemaVersion: 1,
    },
    {
      id: "in",
      projectId: "p1",
      type: "PUNCH_IN",
      occurredAt: "2026-01-05T09:00:00.000Z",
      recordedAt: "2026-01-05T09:00:00.000Z",
      deviceId: "test",
      payload: { source: "timer" },
      schemaVersion: 1,
    },
  ];
}

function activeContext(shiftMinutes = 60, elapsedMinutes = 0) {
  const start = new Date("2026-01-05T09:00:00.000Z").getTime();
  const projection = projectLedger(eventsFor(shiftMinutes));
  const project = makeProject({ shiftMinutes });
  const session: Session = projection.activeByProject.get("p1")!;
  const now = start + elapsedMinutes * 60_000;
  const metrics = getSessionMetrics(session, shiftMinutes, now);
  return { now, project, session, metrics };
}

const ev = (id: string) => getNotificationDefinition(id)!;

describe("notification definitions", () => {
  it("exposes a registry that drives the settings UI", () => {
    const ids = notificationDefinitions.map((d) => d.id);
    expect(ids).toEqual([
      "shift-starting-soon",
      "shift-ending-soon",
      "overtime-started",
      "overtime-hourly",
    ]);
  });

  it("shift-starting-soon fires only within the lead window and when not tracking", () => {
    const def = ev("shift-starting-soon");
    const project = makeProject({
      schedule: { days: [1], startTime: "10:00" },
    });
    const now = new Date(2026, 0, 5, 9, 50, 0).getTime(); // Monday 09:50 local
    const result = def.evaluate({ now, project, session: null, metrics: null }, { leadMinutes: 15 });
    expect(result?.title).toContain("starts soon");
    expect(result?.dedupeKey).toContain("shift-start:p1");

    const tooEarly = new Date(2026, 0, 5, 9, 30, 0).getTime();
    expect(def.evaluate({ now: tooEarly, project, session: null, metrics: null }, { leadMinutes: 15 })).toBeNull();

    // Already tracking -> no shift-start reminder
    const ctx = activeContext();
    expect(
      def.evaluate({ now: ctx.now, project: { ...project }, session: ctx.session, metrics: ctx.metrics }, { leadMinutes: 15 })
    ).toBeNull();
  });

  it("shift-ending-soon fires during the lead window before shift completion", () => {
    const def = ev("shift-ending-soon");
    const ctx = activeContext(60, 52); // 8 minutes remaining, lead 10
    const result = def.evaluate(ctx, { leadMinutes: 10 });
    expect(result?.title).toContain("ending soon");

    const early = activeContext(60, 30);
    expect(def.evaluate(early, { leadMinutes: 10 })).toBeNull();
  });

  it("overtime-started fires only after the shift is complete", () => {
    const def = ev("overtime-started");
    const before = activeContext(60, 59);
    expect(def.evaluate(before, {})).toBeNull();

    const at = activeContext(60, 60);
    expect(def.evaluate(at, {})).toBeNull();

    const after = activeContext(60, 61);
    const result = def.evaluate(after, {});
    expect(result?.title).toContain("overtime started");
    expect(result?.dedupeKey).toBe("overtime-start:in");
  });

  it("overtime-hourly fires every configured interval of overtime", () => {
    const def = ev("overtime-hourly");
    // 60m shift + 30m overtime -> no hourly reminder yet
    expect(def.evaluate(activeContext(60, 90), { intervalMinutes: 60 })).toBeNull();

    const firstHour = activeContext(60, 121); // 61m overtime
    const r1 = def.evaluate(firstHour, { intervalMinutes: 60 });
    expect(r1?.dedupeKey).toBe("overtime-tick:in:1");

    const secondHour = activeContext(60, 181); // 121m overtime
    const r2 = def.evaluate(secondHour, { intervalMinutes: 60 });
    expect(r2?.dedupeKey).toBe("overtime-tick:in:2");
    expect(r2?.dedupeKey).not.toBe(r1?.dedupeKey);
  });
});
