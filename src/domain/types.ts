export const EVENT_TYPES = [
  "PROJECT_CREATED",
  "PROJECT_UPDATED",
  "PROJECT_ARCHIVED",
  "PROJECT_RESTORED",
  "PUNCH_IN",
  "PUNCH_OUT",
  "BREAK_START",
  "BREAK_END",
  "PUNCH_CORRECTED",
  "PUNCH_VOIDED",
] as const;

export type EventType = (typeof EVENT_TYPES)[number];

export const TIME_EVENT_TYPES: EventType[] = [
  "PUNCH_IN",
  "PUNCH_OUT",
  "BREAK_START",
  "BREAK_END",
];

export const AUDIT_ONLY_EVENT_TYPES: EventType[] = ["PUNCH_CORRECTED", "PUNCH_VOIDED"];

export type PunchSource = "timer" | "manual" | "import";

export interface ProjectSchedule {
  /** Days of week, 0 = Sunday … 6 = Saturday */
  days: number[];
  /** Local time in HH:mm format */
  startTime: string;
}

export interface Project {
  id: string;
  name: string;
  shiftMinutes: number;
  breakMinutes: number;
  color: string;
  schedule: ProjectSchedule | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectChanges {
  name?: string;
  shiftMinutes?: number;
  breakMinutes?: number;
  color?: string;
  schedule?: ProjectSchedule | null;
}

export interface ProjectCreatedPayload extends ProjectChanges {
  name: string;
  shiftMinutes: number;
  breakMinutes: number;
  color: string;
  schedule: ProjectSchedule | null;
}

export interface EventPayloads {
  PROJECT_CREATED: ProjectCreatedPayload;
  PROJECT_UPDATED: { changes: ProjectChanges };
  PROJECT_ARCHIVED: Record<string, never>;
  PROJECT_RESTORED: Record<string, never>;
  PUNCH_IN: { source?: PunchSource };
  PUNCH_OUT: { source?: PunchSource };
  BREAK_START: { source?: PunchSource };
  BREAK_END: { source?: PunchSource };
  PUNCH_CORRECTED: { newOccurredAt: string };
  PUNCH_VOIDED: Record<string, never>;
}

export interface LedgerEvent<T extends EventType = EventType> {
  id: string;
  projectId: string;
  type: T;
  /** Effective business time of the event (ISO string) */
  occurredAt: string;
  /** When the event was appended to the ledger (ISO string) */
  recordedAt: string;
  deviceId: string;
  payload: EventPayloads[T];
  /** Required for corrections, voids and manual punches */
  comment?: string;
  targetEventId?: string;
  importedFrom?: "v1";
  schemaVersion: 1;
}

export interface BreakSegment {
  startEventId: string;
  endEventId: string | null;
  startEvent: LedgerEvent;
  endEvent: LedgerEvent | null;
  start: number;
  end: number | null;
  /** Auto-closed because the shift ended while on break */
  autoClosed?: boolean;
}

export interface Session {
  id: string;
  projectId: string;
  inEventId: string;
  outEventId: string | null;
  inEvent: LedgerEvent;
  outEvent: LedgerEvent | null;
  start: number;
  end: number | null;
  breaks: BreakSegment[];
  /** True when the session has no punch-out yet */
  incomplete: boolean;
  /** True only for the most recent open session of a project */
  active: boolean;
  /** True for the active session while on break */
  onBreak: boolean;
}

export interface LiveMetrics {
  grossMs: number;
  breakMs: number;
  workedMs: number;
  overtimeMs: number;
  remainingMs: number;
  onBreak: boolean;
  overtimeOn: boolean;
  projectedEnd: number | null;
}

export interface SessionWithMetrics {
  session: Session;
  metrics: LiveMetrics;
}

export interface DaySummary {
  dayKey: string;
  sessions: Session[];
  workedMs: number;
  breakMs: number;
  overtimeMs: number;
  hasIncomplete: boolean;
  hasActive: boolean;
}

export interface LedgerProjection {
  events: LedgerEvent[];
  projects: Project[];
  projectById: Map<string, Project>;
  sessions: Session[];
  sessionsByProject: Map<string, Session[]>;
  sessionsByDay: Map<string, Session[]>;
  activeByProject: Map<string, Session>;
  /** Base time events and their effective state after corrections/voids */
  effectiveTimeEvents: EffectiveTimeEvent[];
  correctionsByTarget: Map<string, LedgerEvent[]>;
}

export interface EffectiveTimeEvent {
  event: LedgerEvent;
  effectiveMs: number;
  effectiveIso: string;
  originalMs: number;
  corrected: boolean;
  correctionEvent: LedgerEvent | null;
}

export interface BackupPayload {
  format: "attendance-log";
  schemaVersion: 2;
  exportedAt: string;
  appVersion: string;
  scope: "all" | "project";
  projectId?: string;
  events: LedgerEvent[];
  settings?: BackupSettings;
}

export interface BackupSettings {
  theme?: "light" | "dark" | "system";
  notifications?: unknown;
}

export const PROJECT_COLORS = [
  "#6366f1",
  "#8b5cf6",
  "#ec4899",
  "#f43f5e",
  "#f97316",
  "#f59e0b",
  "#10b981",
  "#14b8a6",
  "#06b6d4",
  "#3b82f6",
] as const;
