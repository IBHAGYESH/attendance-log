import { db } from "@/db/db";
import { importLedgerEvents } from "@/db/ledgerRepository";
import { backupPayloadSchema, formatZodError } from "@/domain/schemas";
import { projectLedger } from "@/domain/ledger";
import type { BackupPayload, BackupSettings, LedgerEvent } from "@/domain/types";
import { localDayKey } from "@/domain/time";
import { useNotificationStore, type NotificationPreferences } from "@/stores/notificationStore";
import { useThemeStore, type ThemeMode } from "@/stores/themeStore";

export interface BackupSummary {
  projects: Array<{ id: string; name: string; eventCount: number }>;
  eventCount: number;
  sessionCount: number;
  dayCount: number;
  hasSettings: boolean;
  exportedAt: string;
  scope: "all" | "project";
}

function currentSettings(): BackupSettings {
  const notifications = useNotificationStore.getState();
  return {
    theme: useThemeStore.getState().mode,
    notifications: {
      masterEnabled: notifications.masterEnabled,
      enabled: notifications.enabled,
      params: notifications.params,
    } satisfies NotificationPreferences,
  };
}

export async function buildBackup(options: {
  scope: "all" | "project";
  projectId?: string;
}): Promise<BackupPayload> {
  let events = await db.events.toArray();
  if (options.scope === "project") {
    if (!options.projectId) throw new Error("Select a project to export.");
    events = events.filter((event) => event.projectId === options.projectId);
  }
  events.sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));

  return {
    format: "attendance-log",
    schemaVersion: 2,
    exportedAt: new Date().toISOString(),
    appVersion: typeof __APP_VERSION__ !== "undefined" ? __APP_VERSION__ : "1.0.0",
    scope: options.scope,
    ...(options.scope === "project" ? { projectId: options.projectId } : {}),
    events,
    ...(options.scope === "all" ? { settings: currentSettings() } : {}),
  };
}

export function backupFilename(payload: Pick<BackupPayload, "scope" | "projectId">): string {
  const date = localDayKey(new Date());
  if (payload.scope === "project" && payload.projectId) {
    return `attendance-log-project-${payload.projectId.slice(0, 8)}-${date}.json`;
  }
  return `attendance-log-all-${date}.json`;
}

export async function exportBackup(options: {
  scope: "all" | "project";
  projectId?: string;
}): Promise<{ filename: string; payload: BackupPayload }> {
  const payload = await buildBackup(options);
  const filename = backupFilename(payload);
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return { filename, payload };
}

export function parseBackupText(text: string): { payload: BackupPayload; summary: BackupSummary } {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON.");
  }
  const parsed = backupPayloadSchema.safeParse(json);
  if (!parsed.success) {
    throw new Error(`Invalid backup file: ${formatZodError(parsed.error)}`);
  }
  const payload = parsed.data as unknown as BackupPayload;
  const projection = projectLedger(payload.events);
  const projectCounts = new Map<string, number>();
  for (const event of payload.events) {
    projectCounts.set(event.projectId, (projectCounts.get(event.projectId) ?? 0) + 1);
  }
  const days = new Set(projection.sessions.map((s) => localDayKey(s.start)));
  const summary: BackupSummary = {
    projects: projection.projects.map((project) => ({
      id: project.id,
      name: project.name,
      eventCount: projectCounts.get(project.id) ?? 0,
    })),
    eventCount: payload.events.length,
    sessionCount: projection.sessions.length,
    dayCount: days.size,
    hasSettings: Boolean(payload.settings),
    exportedAt: payload.exportedAt,
    scope: payload.scope ?? "all",
  };
  return { payload, summary };
}

export async function importBackup(options: {
  payload: BackupPayload;
  mode: "merge" | "replace";
  applySettings?: boolean;
}): Promise<{ imported: number; skipped: number }> {
  const result = await importLedgerEvents(options.payload.events, options.mode);

  if (options.applySettings && options.payload.settings) {
    const settings = options.payload.settings;
    if (settings.theme === "light" || settings.theme === "dark" || settings.theme === "system") {
      useThemeStore.getState().setMode(settings.theme as ThemeMode);
    }
    const notifications = settings.notifications as NotificationPreferences | undefined;
    if (
      notifications &&
      typeof notifications === "object" &&
      typeof notifications.masterEnabled === "boolean"
    ) {
      useNotificationStore.setState({
        masterEnabled: notifications.masterEnabled,
        enabled: notifications.enabled ?? {},
        params: notifications.params ?? {},
      });
    }
  }

  return result;
}

export async function countDuplicateEvents(events: LedgerEvent[]): Promise<number> {
  const existingIds = new Set(await db.events.toCollection().primaryKeys());
  return events.filter((event) => existingIds.has(event.id)).length;
}
