import CryptoJS from "crypto-js";
import { PROJECT_COLORS, type LedgerEvent } from "@/domain/types";

const LEGACY_SECRET = "TEST";
const MIGRATION_KEY = "attendance-log:v1-migration";

interface LegacyProject {
  id: string;
  projectName?: string;
  projectHours?: number;
  projectBreakMinutes?: number;
}

interface LegacyToggleRecord {
  record: string;
  type: string;
}

interface LegacyDayData {
  toggleRecords?: LegacyToggleRecord[];
  startTime?: string | null;
  finishTime?: string | null;
}

export interface LegacyMigrationPreview {
  projects: Array<{ id: string; name: string; dayCount: number }>;
  dayCount: number;
  eventCount: number;
  events: LedgerEvent[];
}

function decryptLegacy(keyName: string): unknown | null {
  if (typeof localStorage === "undefined") return null;
  const encrypted = localStorage.getItem(keyName);
  if (!encrypted) return null;
  try {
    const decrypted = CryptoJS.AES.decrypt(encrypted, LEGACY_SECRET).toString(CryptoJS.enc.Utf8);
    if (!decrypted) return null;
    return JSON.parse(decrypted);
  } catch {
    return null;
  }
}

const LEGACY_TYPE_MAP: Record<string, LedgerEvent["type"]> = {
  "WORK START": "PUNCH_IN",
  "WORK STOP": "PUNCH_OUT",
  "BREAK START": "BREAK_START",
  "BREAK STOP": "BREAK_END",
};

function toIso(value: string | number | Date | null | undefined): string | null {
  if (value == null) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function detectLegacyData(): LegacyMigrationPreview | null {
  if (typeof localStorage === "undefined") return null;
  const raw = decryptLegacy("projects") as { projects?: LegacyProject[] } | null;
  if (!raw || !Array.isArray(raw.projects) || raw.projects.length === 0) return null;

  const seenIds = new Set<string>();
  const events: LedgerEvent[] = [];
  const projectSummaries: LegacyMigrationPreview["projects"] = [];
  let totalDays = 0;

  const allKeys: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key) allKeys.push(key);
  }

  raw.projects.forEach((project, projectIndex) => {
    if (!project?.id) return;
    const dayKeys = allKeys.filter((k) => k.startsWith(`x-app-ct-${project.id}-`));
    const days: LegacyDayData[] = [];
    for (const key of dayKeys) {
      const data = decryptLegacy(key) as LegacyDayData | null;
      if (data) days.push(data);
    }
    totalDays += days.length;
    projectSummaries.push({
      id: project.id,
      name: project.projectName ?? "Imported project",
      dayCount: days.length,
    });

    const titles = days.flatMap((d) => d.toggleRecords ?? []);
    const earliest = titles
      .map((r) => new Date(r.record).getTime())
      .filter((n) => !Number.isNaN(n))
      .sort((a, b) => a - b)[0];

    const projectEventId = `legacy-project-${project.id}`;
    if (!seenIds.has(projectEventId)) {
      seenIds.add(projectEventId);
      const createdAt = earliest ? new Date(earliest - 1000).toISOString() : new Date().toISOString();
      events.push({
        id: projectEventId,
        projectId: project.id,
        type: "PROJECT_CREATED",
        occurredAt: createdAt,
        recordedAt: createdAt,
        deviceId: "legacy-v1",
        payload: {
          name: project.projectName ?? "Imported project",
          shiftMinutes: Number(project.projectHours) > 0 ? Number(project.projectHours) : 480,
          breakMinutes: Number(project.projectBreakMinutes) || 0,
          color: PROJECT_COLORS[projectIndex % PROJECT_COLORS.length],
          schedule: null,
        },
        importedFrom: "v1",
        schemaVersion: 1,
      });
    }

    for (const day of days) {
      let records = day.toggleRecords ?? [];
      if (records.length === 0 && day.startTime) {
        records = [{ record: day.startTime, type: "WORK START" }];
        if (day.finishTime) records.push({ record: day.finishTime, type: "WORK STOP" });
      }
      for (const record of records) {
        const type = LEGACY_TYPE_MAP[record.type];
        if (!type) continue;
        const iso = toIso(record.record);
        if (!iso) continue;
        const id = `legacy-${project.id}-${type}-${new Date(iso).getTime()}`;
        if (seenIds.has(id)) continue;
        seenIds.add(id);
        events.push({
          id,
          projectId: project.id,
          type,
          occurredAt: iso,
          recordedAt: iso,
          deviceId: "legacy-v1",
          payload: { source: "import" } as never,
          importedFrom: "v1",
          schemaVersion: 1,
        });
      }
    }
  });

  if (events.length === 0) return null;
  events.sort((a, b) => a.occurredAt.localeCompare(b.occurredAt));

  return {
    projects: projectSummaries,
    dayCount: totalDays,
    eventCount: events.length,
    events,
  };
}

export function isLegacyMigrationHandled(): boolean {
  if (typeof localStorage === "undefined") return true;
  return Boolean(localStorage.getItem(MIGRATION_KEY));
}

export function markLegacyMigration(status: "imported" | "dismissed"): void {
  localStorage.setItem(MIGRATION_KEY, status);
}
