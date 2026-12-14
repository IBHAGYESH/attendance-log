import { beforeEach, describe, expect, it } from "vitest";
import CryptoJS from "crypto-js";
import {
  detectLegacyData,
  isLegacyMigrationHandled,
  markLegacyMigration,
} from "./legacyMigration";

function encryptLegacy(key: string, data: unknown) {
  const encrypted = CryptoJS.AES.encrypt(JSON.stringify(data), "TEST").toString();
  localStorage.setItem(key, encrypted);
}

describe("legacy v1 migration", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("detects and converts old encrypted project/day logs into ledger events", () => {
    encryptLegacy("projects", {
      projects: [{ id: "old-1", projectName: "Old Client", projectHours: 480, projectBreakMinutes: 30 }],
      current: "old-1",
    });
    encryptLegacy("x-app-ct-old-1-1/5/2026", {
      toggleRecords: [
        { record: "2026-01-05T09:00:00.000Z", type: "WORK START" },
        { record: "2026-01-05T10:00:00.000Z", type: "BREAK START" },
        { record: "2026-01-05T10:15:00.000Z", type: "BREAK STOP" },
        { record: "2026-01-05T17:00:00.000Z", type: "WORK STOP" },
      ],
    });

    const preview = detectLegacyData();
    expect(preview).not.toBeNull();
    expect(preview!.projects).toHaveLength(1);
    expect(preview!.projects[0].name).toBe("Old Client");
    expect(preview!.dayCount).toBe(1);
    expect(preview!.eventCount).toBe(5);

    const types = preview!.events.map((e) => e.type);
    expect(types).toEqual([
      "PROJECT_CREATED",
      "PUNCH_IN",
      "BREAK_START",
      "BREAK_END",
      "PUNCH_OUT",
    ]);
    const created = preview!.events.find((e) => e.type === "PROJECT_CREATED")!;
    expect(created.payload).toMatchObject({ shiftMinutes: 480, breakMinutes: 30 });
    expect(preview!.events.every((e) => e.importedFrom === "v1")).toBe(true);
    // Original encrypted keys remain untouched as a backup
    expect(localStorage.getItem("projects")).toBeTruthy();
    expect(localStorage.getItem("x-app-ct-old-1-1/5/2026")).toBeTruthy();
  });

  it("returns null when there is no legacy data and tracks handled state", () => {
    expect(detectLegacyData()).toBeNull();
    expect(isLegacyMigrationHandled()).toBe(false);
    markLegacyMigration("dismissed");
    expect(isLegacyMigrationHandled()).toBe(true);
  });

  it("is deterministic so importing twice deduplicates by event id", () => {
    encryptLegacy("projects", {
      projects: [{ id: "old-1", projectName: "Old", projectHours: 60, projectBreakMinutes: 0 }],
      current: "old-1",
    });
    encryptLegacy("x-app-ct-old-1-1/5/2026", {
      toggleRecords: [{ record: "2026-01-05T09:00:00.000Z", type: "WORK START" }],
    });
    const first = detectLegacyData()!;
    const second = detectLegacyData()!;
    expect(first.events.map((e) => e.id)).toEqual(second.events.map((e) => e.id));
  });
});
