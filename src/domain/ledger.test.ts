import { describe, expect, it } from "vitest";
import {
  getDayAuditEvents,
  getSessionMetrics,
  projectLedger,
} from "./ledger";
import type { LedgerEvent } from "./types";

const PROJECT_ID = "p1";

function iso(offsetMinutes: number, base = "2026-01-05T09:00:00.000Z"): string {
  return new Date(new Date(base).getTime() + offsetMinutes * 60_000).toISOString();
}

function projectCreated(id = PROJECT_ID, shiftMinutes = 480, color = "#6366f1"): LedgerEvent {
  return {
    id: `created-${id}`,
    projectId: id,
    type: "PROJECT_CREATED",
    occurredAt: "2026-01-01T00:00:00.000Z",
    recordedAt: "2026-01-01T00:00:00.000Z",
    deviceId: "test",
    payload: {
      name: `Project ${id}`,
      shiftMinutes,
      breakMinutes: 30,
      color,
      schedule: null,
    },
    schemaVersion: 1,
  };
}

function ev(
  id: string,
  type: LedgerEvent["type"],
  occurredAt: string,
  extra: Partial<LedgerEvent> = {},
  projectId = PROJECT_ID
): LedgerEvent {
  return {
    id,
    projectId,
    type,
    occurredAt,
    recordedAt: extra.recordedAt ?? occurredAt,
    deviceId: "test",
    payload: (extra.payload ?? { source: "timer" }) as never,
    ...extra,
    schemaVersion: 1,
  };
}

describe("ledger projection — tracking and overtime", () => {
  const start = new Date("2026-01-05T09:00:00.000Z").getTime();

  it("does NOT start overtime before the configured shift is completed", () => {
    const events = [
      projectCreated(PROJECT_ID, 60),
      ev("in", "PUNCH_IN", iso(0)),
    ];
    const projection = projectLedger(events);
    const session = projection.activeByProject.get(PROJECT_ID)!;
    expect(session.active).toBe(true);

    // 30 minutes in
    const m30 = getSessionMetrics(session, 60, start + 30 * 60_000);
    expect(m30.workedMs).toBe(30 * 60_000);
    expect(m30.overtimeOn).toBe(false);
    expect(m30.overtimeMs).toBe(0);
    expect(m30.remainingMs).toBe(30 * 60_000);

    // Exactly at shift completion: still no overtime
    const m60 = getSessionMetrics(session, 60, start + 60 * 60_000);
    expect(m60.overtimeOn).toBe(false);
    expect(m60.overtimeMs).toBe(0);

    // One minute past shift: overtime begins
    const m61 = getSessionMetrics(session, 60, start + 61 * 60_000);
    expect(m61.overtimeOn).toBe(true);
    expect(m61.overtimeMs).toBe(60_000);
  });

  it("pauses work and overtime while on break", () => {
    const events = [
      projectCreated(PROJECT_ID, 60),
      ev("in", "PUNCH_IN", iso(0)),
      ev("bs", "BREAK_START", iso(70)), // already 10m overtime when break starts
      ev("be", "BREAK_END", iso(85)),
      ev("out", "PUNCH_OUT", iso(100)),
    ];
    const session = projectLedger(events).sessions[0];
    const m = getSessionMetrics(session, 60, start + 200 * 60_000);
    // 100m gross - 15m break = 85m worked -> 25m overtime
    expect(m.grossMs).toBe(100 * 60_000);
    expect(m.breakMs).toBe(15 * 60_000);
    expect(m.workedMs).toBe(85 * 60_000);
    expect(m.overtimeMs).toBe(25 * 60_000);

    // Live during break: worked frozen at 70m, break ongoing
    const liveEvents = [projectCreated(PROJECT_ID, 60), ev("in", "PUNCH_IN", iso(0)), ev("bs", "BREAK_START", iso(70))];
    const liveSession = projectLedger(liveEvents).activeByProject.get(PROJECT_ID)!;
    const live = getSessionMetrics(liveSession, 60, start + 90 * 60_000);
    expect(live.onBreak).toBe(true);
    expect(live.workedMs).toBe(70 * 60_000);
    expect(live.breakMs).toBe(20 * 60_000);
    expect(live.overtimeMs).toBe(10 * 60_000);
  });

  it("tracks multiple projects simultaneously and independently", () => {
    const events = [
      projectCreated("p1", 60, "#6366f1"),
      projectCreated("p2", 120, "#14b8a6"),
      ev("p1-in", "PUNCH_IN", iso(0), {}, "p1"),
      ev("p2-in", "PUNCH_IN", iso(30), {}, "p2"),
    ];
    const projection = projectLedger(events);
    expect(projection.activeByProject.size).toBe(2);
    const s1 = projection.activeByProject.get("p1")!;
    const s2 = projection.activeByProject.get("p2")!;
    const now = start + 90 * 60_000;
    const m1 = getSessionMetrics(s1, 60, now);
    const m2 = getSessionMetrics(s2, 120, now);
    expect(m1.workedMs).toBe(90 * 60_000);
    expect(m1.overtimeMs).toBe(30 * 60_000);
    expect(m2.workedMs).toBe(60 * 60_000);
    expect(m2.overtimeMs).toBe(0);
    expect(projection.sessions).toHaveLength(2);
  });

  it("handles a missing punch-out and a new punch-in the next day", () => {
    const events = [
      projectCreated("p1", 480),
      ev("in-day1", "PUNCH_IN", "2026-01-05T09:00:00.000Z"),
      ev("in-day2", "PUNCH_IN", "2026-01-06T09:00:00.000Z"),
    ];
    const projection = projectLedger(events);
    const sessions = projection.sessionsByProject.get("p1")!;
    expect(sessions).toHaveLength(2);
    expect(sessions[0].incomplete).toBe(true);
    expect(sessions[0].active).toBe(false);
    expect(sessions[1].active).toBe(true);
    expect(projection.activeByProject.get("p1")!.id).toBe("in-day2");
  });

  it("auto-closes an open break when punching out", () => {
    const events = [
      projectCreated("p1", 480),
      ev("in", "PUNCH_IN", iso(0)),
      ev("bs", "BREAK_START", iso(60)),
      ev("out", "PUNCH_OUT", iso(90)),
    ];
    const session = projectLedger(events).sessions[0];
    expect(session.onBreak).toBe(false);
    expect(session.breaks[0].end).toBe(new Date(iso(90)).getTime());
    expect(session.breaks[0].autoClosed).toBe(true);
    const m = getSessionMetrics(session, 480, start + 1000 * 60_000);
    expect(m.workedMs).toBe(60 * 60_000);
    expect(m.breakMs).toBe(30 * 60_000);
  });
});

describe("ledger projection — immutable corrections", () => {
  it("appends corrections without editing the original and uses the latest one", () => {
    const original = ev("in", "PUNCH_IN", "2026-01-05T09:00:00.000Z");
    const events: LedgerEvent[] = [
      projectCreated("p1", 480),
      original,
      ev(
        "corr1",
        "PUNCH_CORRECTED",
        "2026-01-05T12:00:00.000Z",
        {
          targetEventId: "in",
          payload: { newOccurredAt: "2026-01-05T09:15:00.000Z" } as never,
          comment: "Actually started at 09:15",
          recordedAt: "2026-01-05T12:00:00.000Z",
        }
      ),
      ev(
        "corr2",
        "PUNCH_CORRECTED",
        "2026-01-05T12:05:00.000Z",
        {
          targetEventId: "in",
          payload: { newOccurredAt: "2026-01-05T09:30:00.000Z" } as never,
          comment: "Checked calendar — 09:30 is correct",
          recordedAt: "2026-01-05T12:05:00.000Z",
        }
      ),
      ev("out", "PUNCH_OUT", "2026-01-05T17:30:00.000Z"),
    ];

    const projection = projectLedger(events);
    const session = projection.sessions[0];
    expect(session.inEventId).toBe("in");
    // Original event is untouched in the ledger
    expect(events[1]).toBe(original);
    expect(original.occurredAt).toBe("2026-01-05T09:00:00.000Z");

    // Effective session starts at the latest correction time
    expect(session.start).toBe(new Date("2026-01-05T09:30:00.000Z").getTime());
    expect(session.end).toBe(new Date("2026-01-05T17:30:00.000Z").getTime());

    const effective = projection.effectiveTimeEvents.find((e) => e.event.id === "in")!;
    expect(effective.corrected).toBe(true);
    expect(effective.effectiveIso).toBe("2026-01-05T09:30:00.000Z");
    expect(effective.correctionEvent?.comment).toBe("Checked calendar — 09:30 is correct");
    expect(projection.correctionsByTarget.get("in")).toHaveLength(2);
  });

  it("voids an entry with a new event while keeping the audit trail", () => {
    const events: LedgerEvent[] = [
      projectCreated("p1", 480),
      ev("in", "PUNCH_IN", "2026-01-05T09:00:00.000Z"),
      ev("out-wrong", "PUNCH_OUT", "2026-01-05T12:00:00.000Z"),
      ev(
        "void",
        "PUNCH_VOIDED",
        "2026-01-05T13:00:00.000Z",
        { targetEventId: "out-wrong", payload: {} as never, comment: "Wrong punch" }
      ),
      ev("out-real", "PUNCH_OUT", "2026-01-05T17:00:00.000Z"),
    ];
    const projection = projectLedger(events);
    expect(projection.sessions).toHaveLength(1);
    expect(projection.sessions[0].outEventId).toBe("out-real");
    const audit = getDayAuditEvents(projection.events, "2026-01-05");
    const ids = audit.map((e) => e.id);
    expect(ids).toContain("in");
    expect(ids).toContain("out-wrong");
    expect(ids).toContain("out-real");
    expect(ids).toContain("void");
  });

  it("moves a session to another day when its punch-in is corrected", () => {
    const events: LedgerEvent[] = [
      projectCreated("p1", 480),
      ev("in", "PUNCH_IN", "2026-01-05T23:30:00.000Z"),
      ev("out", "PUNCH_OUT", "2026-01-06T01:30:00.000Z"),
      ev("corr", "PUNCH_CORRECTED", "2026-01-06T10:00:00.000Z", {
        targetEventId: "in",
        payload: { newOccurredAt: "2026-01-06T00:30:00.000Z" } as never,
        comment: "Shift started after midnight",
      }),
    ];
    const projection = projectLedger(events);
    expect(projection.sessionsByDay.has("2026-01-05")).toBe(false);
    expect(projection.sessionsByDay.has("2026-01-06")).toBe(true);
  });

  it("reflects project shift changes in derived overtime", () => {
    const events: LedgerEvent[] = [
      projectCreated("p1", 120),
      ev("in", "PUNCH_IN", "2026-01-05T09:00:00.000Z"),
      ev("out", "PUNCH_OUT", "2026-01-05T12:00:00.000Z"),
      ev("upd", "PROJECT_UPDATED", "2026-01-06T00:00:00.000Z", {
        payload: { changes: { shiftMinutes: 180 } } as never,
      }),
    ];
    const projection = projectLedger(events);
    const session = projection.sessions[0];
    const m = getSessionMetrics(session, projection.projectById.get("p1")!.shiftMinutes, 0);
    expect(m.workedMs).toBe(3 * 60 * 60_000);
    expect(m.overtimeMs).toBe(0);
  });
});
