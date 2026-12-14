import { describe, expect, it } from "vitest";
import { buildEvent } from "./ledgerRepository";
import { backupPayloadSchema } from "@/domain/schemas";
import { parseBackupText } from "@/features/backup/backup";
import {
  formatClock,
  formatDuration,
  fromDateTimeLocalValue,
  localDayKey,
  toDateTimeLocalValue,
} from "@/domain/time";

describe("append-only repository validation", () => {
  it("requires a comment for manual punches", () => {
    expect(() =>
      buildEvent({
        projectId: "p1",
        type: "PUNCH_IN",
        payload: { source: "manual" },
        occurredAt: "2026-01-05T09:00:00.000Z",
      })
    ).toThrow(/comment is mandatory/i);
  });

  it("requires a comment for corrections and voids", () => {
    expect(() =>
      buildEvent({
        projectId: "p1",
        type: "PUNCH_CORRECTED",
        targetEventId: "in",
        payload: { newOccurredAt: "2026-01-05T09:15:00.000Z" },
        comment: "   ",
      })
    ).toThrow(/comment is mandatory/i);

    expect(() =>
      buildEvent({
        projectId: "p1",
        type: "PUNCH_VOIDED",
        targetEventId: "in",
        payload: {},
        comment: "",
      })
    ).toThrow(/comment is mandatory/i);
  });

  it("allows timer punches without a comment and trims provided comments", () => {
    const event = buildEvent({
      projectId: "p1",
      type: "PUNCH_IN",
      payload: { source: "timer" },
    });
    expect(event.comment).toBeUndefined();
    expect(event.schemaVersion).toBe(1);

    const manual = buildEvent({
      projectId: "p1",
      type: "PUNCH_OUT",
      payload: { source: "manual" },
      comment: "  forgot timer  ",
    });
    expect(manual.comment).toBe("forgot timer");
  });
});

describe("backup validation", () => {
  const validBackup = {
    format: "attendance-log",
    schemaVersion: 2,
    exportedAt: "2026-01-06T10:00:00.000Z",
    appVersion: "1.0.0",
    scope: "all",
    events: [
      {
        id: "created",
        projectId: "p1",
        type: "PROJECT_CREATED",
        occurredAt: "2026-01-01T00:00:00.000Z",
        recordedAt: "2026-01-01T00:00:00.000Z",
        deviceId: "test",
        payload: { name: "Client", shiftMinutes: 480, breakMinutes: 30, color: "#6366f1", schedule: null },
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
      {
        id: "out",
        projectId: "p1",
        type: "PUNCH_OUT",
        occurredAt: "2026-01-05T17:00:00.000Z",
        recordedAt: "2026-01-05T17:00:00.000Z",
        deviceId: "test",
        payload: { source: "timer" },
        schemaVersion: 1,
      },
    ],
  };

  it("parses and summarises a valid backup", () => {
    const { payload, summary } = parseBackupText(JSON.stringify(validBackup));
    expect(payload.events).toHaveLength(3);
    expect(summary.projects[0].name).toBe("Client");
    expect(summary.sessionCount).toBe(1);
    expect(summary.dayCount).toBe(1);
  });

  it("rejects invalid JSON and malformed backups", () => {
    expect(() => parseBackupText("{nope")).toThrow(/valid JSON/i);
    expect(() => parseBackupText(JSON.stringify({ format: "other" }))).toThrow(/Invalid backup/i);
    expect(
      backupPayloadSchema.safeParse({ ...validBackup, events: [{ id: "x" }] }).success
    ).toBe(false);
  });
});

describe("time helpers", () => {
  it("formats clocks beyond 24 hours and compact durations", () => {
    expect(formatClock(0)).toBe("00:00:00");
    expect(formatClock(90_000)).toBe("00:01:30");
    expect(formatClock(25 * 3_600_000)).toBe("25:00:00");
    expect(formatDuration(90 * 60_000)).toBe("1h 30m");
    expect(formatDuration(45 * 60_000, { compact: true })).toBe("45m");
  });

  it("round-trips datetime-local values and local day keys", () => {
    const date = new Date(2026, 4, 12, 14, 45, 0);
    const local = toDateTimeLocalValue(date);
    expect(local).toBe("2026-05-12T14:45");
    const iso = fromDateTimeLocalValue(local);
    expect(new Date(iso).getTime()).toBe(date.getTime());
    expect(localDayKey(date)).toBe("2026-05-12");
  });
});
