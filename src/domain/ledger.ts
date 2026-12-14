import {
  AUDIT_ONLY_EVENT_TYPES,
  PROJECT_COLORS,
  TIME_EVENT_TYPES,
  type BreakSegment,
  type DaySummary,
  type EffectiveTimeEvent,
  type EventType,
  type LedgerEvent,
  type LedgerProjection,
  type LiveMetrics,
  type Project,
  type ProjectChanges,
  type ProjectCreatedPayload,
  type Session,
} from "./types";
import { localDayKey } from "./time";

function isTimeEvent(type: EventType): boolean {
  return TIME_EVENT_TYPES.includes(type);
}

function isAuditOnlyEvent(type: EventType): boolean {
  return AUDIT_ONLY_EVENT_TYPES.includes(type);
}

function parseMs(iso: string): number {
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

function sortEvents(events: LedgerEvent[]): LedgerEvent[] {
  return [...events].sort((a, b) => {
    const byRecorded = parseMs(a.recordedAt) - parseMs(b.recordedAt);
    if (byRecorded !== 0) return byRecorded;
    return a.id.localeCompare(b.id);
  });
}

function applyProjectEvents(
  events: LedgerEvent[]
): { projects: Project[]; projectById: Map<string, Project> } {
  const projectEvents = sortEvents(events.filter((e) => !isTimeEvent(e.type) && !isAuditOnlyEvent(e.type)));
  const map = new Map<string, Project>();

  for (const event of projectEvents) {
    const payload = event.payload as unknown as Record<string, unknown>;
    if (event.type === "PROJECT_CREATED") {
      const created = payload as unknown as ProjectCreatedPayload;
      if (map.has(event.projectId)) continue;
      map.set(event.projectId, {
        id: event.projectId,
        name: created.name ?? "Untitled project",
        shiftMinutes: Number(created.shiftMinutes) || 480,
        breakMinutes: Number(created.breakMinutes) || 0,
        color: created.color || PROJECT_COLORS[0],
        schedule: created.schedule ?? null,
        archived: false,
        createdAt: event.occurredAt,
        updatedAt: event.occurredAt,
      });
    } else if (event.type === "PROJECT_UPDATED") {
      const existing = map.get(event.projectId);
      if (!existing) continue;
      const changes = (payload.changes ?? {}) as ProjectChanges;
      map.set(event.projectId, {
        ...existing,
        ...changes,
        updatedAt: event.occurredAt,
      });
    } else if (event.type === "PROJECT_ARCHIVED") {
      const existing = map.get(event.projectId);
      if (existing) map.set(event.projectId, { ...existing, archived: true, updatedAt: event.occurredAt });
    } else if (event.type === "PROJECT_RESTORED") {
      const existing = map.get(event.projectId);
      if (existing) map.set(event.projectId, { ...existing, archived: false, updatedAt: event.occurredAt });
    }
  }

  // Recover projects that only have time events (e.g. partial imports)
  for (const event of events) {
    if (map.has(event.projectId)) continue;
    if (!isTimeEvent(event.type) && !isAuditOnlyEvent(event.type)) continue;
    map.set(event.projectId, {
      id: event.projectId,
      name: "Recovered project",
      shiftMinutes: 480,
      breakMinutes: 0,
      color: PROJECT_COLORS[map.size % PROJECT_COLORS.length],
      schedule: null,
      archived: false,
      createdAt: event.occurredAt,
      updatedAt: event.occurredAt,
    });
  }

  const projects = [...map.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  return { projects, projectById: map };
}

function resolveCorrections(events: LedgerEvent[]): {
  overrides: Map<string, { kind: "corrected"; newIso: string; event: LedgerEvent } | { kind: "voided"; event: LedgerEvent }>;
  correctionsByTarget: Map<string, LedgerEvent[]>;
} {
  const overrides = new Map<
    string,
    { kind: "corrected"; newIso: string; event: LedgerEvent } | { kind: "voided"; event: LedgerEvent }
  >();
  const correctionsByTarget = new Map<string, LedgerEvent[]>();

  const auditEvents = sortEvents(events.filter((e) => isAuditOnlyEvent(e.type)));
  for (const event of auditEvents) {
    if (!event.targetEventId) continue;
    const list = correctionsByTarget.get(event.targetEventId) ?? [];
    list.push(event);
    correctionsByTarget.set(event.targetEventId, list);

    if (event.type === "PUNCH_CORRECTED") {
      const payload = event.payload as unknown as { newOccurredAt?: string };
      if (payload.newOccurredAt) {
        overrides.set(event.targetEventId, {
          kind: "corrected",
          newIso: payload.newOccurredAt,
          event,
        });
      }
    } else if (event.type === "PUNCH_VOIDED") {
      overrides.set(event.targetEventId, { kind: "voided", event });
    }
  }

  return { overrides, correctionsByTarget };
}

function buildEffectiveTimeEvents(
  events: LedgerEvent[],
  overrides: ReturnType<typeof resolveCorrections>["overrides"]
): EffectiveTimeEvent[] {
  const result: EffectiveTimeEvent[] = [];
  for (const event of events) {
    if (!isTimeEvent(event.type)) continue;
    const override = overrides.get(event.id);
    if (override?.kind === "voided") continue;
    const originalMs = parseMs(event.occurredAt);
    const effectiveIso = override?.kind === "corrected" ? override.newIso : event.occurredAt;
    result.push({
      event,
      effectiveMs: parseMs(effectiveIso),
      effectiveIso,
      originalMs,
      corrected: override?.kind === "corrected",
      correctionEvent: override?.kind === "corrected" ? override.event : null,
    });
  }
  return result.sort((a, b) => {
    const byTime = a.effectiveMs - b.effectiveMs;
    if (byTime !== 0) return byTime;
    const byRecorded = parseMs(a.event.recordedAt) - parseMs(b.event.recordedAt);
    if (byRecorded !== 0) return byRecorded;
    return a.event.id.localeCompare(b.event.id);
  });
}

interface MutableBreak {
  startEventId: string;
  endEventId: string | null;
  startEvent: LedgerEvent;
  endEvent: LedgerEvent | null;
  start: number;
  end: number | null;
  autoClosed?: boolean;
}

interface MutableSession {
  inEventId: string;
  outEventId: string | null;
  inEvent: LedgerEvent;
  outEvent: LedgerEvent | null;
  start: number;
  end: number | null;
  breaks: MutableBreak[];
  incomplete: boolean;
  openForProject: boolean;
}

function buildSessionsForProject(projectId: string, effective: EffectiveTimeEvent[]): Session[] {
  const sessions: MutableSession[] = [];
  let current: MutableSession | null = null;

  for (const item of effective) {
    const { event, effectiveMs } = item;

    if (event.type === "PUNCH_IN") {
      if (current) {
        // Previous session was never closed — keep it as an incomplete record
        current.incomplete = true;
        current.openForProject = false;
        sessions.push(current);
      }
      current = {
        inEventId: event.id,
        outEventId: null,
        inEvent: event,
        outEvent: null,
        start: effectiveMs,
        end: null,
        breaks: [],
        incomplete: true,
        openForProject: true,
      };
    } else if (event.type === "PUNCH_OUT") {
      if (!current) continue;
      const endMs = Math.max(effectiveMs, current.start);
      const openBreak = current.breaks.find((b) => b.end == null);
      if (openBreak) {
        openBreak.end = endMs;
        openBreak.autoClosed = true;
      }
      current.end = endMs;
      current.outEventId = event.id;
      current.outEvent = event;
      current.incomplete = false;
      current.openForProject = false;
      sessions.push(current);
      current = null;
    } else if (event.type === "BREAK_START") {
      if (!current) continue;
      if (current.breaks.some((b) => b.end == null)) continue;
      current.breaks.push({
        startEventId: event.id,
        endEventId: null,
        startEvent: event,
        endEvent: null,
        start: Math.max(effectiveMs, current.start),
        end: null,
      });
    } else if (event.type === "BREAK_END") {
      if (!current) continue;
      const openBreak = current.breaks.find((b) => b.end == null);
      if (!openBreak) continue;
      const endMs = Math.max(effectiveMs, openBreak.start);
      openBreak.end = endMs;
      openBreak.endEventId = event.id;
      openBreak.endEvent = event;
    }
  }

  if (current) {
    current.incomplete = true;
    current.openForProject = true;
    sessions.push(current);
  }

  // Only the very last open session can be the active running session
  const lastIndex = sessions.length - 1;
  return sessions.map((s, index) => {
    const isLastOpen = index === lastIndex && s.openForProject;
    const openBreak = isLastOpen ? s.breaks.some((b) => b.end == null) : false;
    return {
      id: s.inEventId,
      projectId,
      inEventId: s.inEventId,
      outEventId: s.outEventId,
      inEvent: s.inEvent,
      outEvent: s.outEvent,
      start: s.start,
      end: s.end,
      breaks: s.breaks as BreakSegment[],
      incomplete: s.incomplete,
      active: isLastOpen,
      onBreak: openBreak,
    };
  });
}

export function projectLedger(events: LedgerEvent[]): LedgerProjection {
  const sortedByRecord = sortEvents(events);
  const { projects, projectById } = applyProjectEvents(sortedByRecord);
  const { overrides, correctionsByTarget } = resolveCorrections(sortedByRecord);

  const timeEvents = sortedByRecord.filter((e) => isTimeEvent(e.type));
  const byProjectRaw = new Map<string, LedgerEvent[]>();
  for (const event of timeEvents) {
    const list = byProjectRaw.get(event.projectId) ?? [];
    list.push(event);
    byProjectRaw.set(event.projectId, list);
  }

  const sessions: Session[] = [];
  const sessionsByProject = new Map<string, Session[]>();
  const activeByProject = new Map<string, Session>();

  for (const [projectId, projectEvents] of byProjectRaw) {
    const effective = buildEffectiveTimeEvents(projectEvents, overrides);
    const projectSessions = buildSessionsForProject(projectId, effective).sort((a, b) => a.start - b.start);
    sessionsByProject.set(projectId, projectSessions);
    sessions.push(...projectSessions);
    const active = [...projectSessions].reverse().find((s) => s.active);
    if (active) activeByProject.set(projectId, active);
  }

  sessions.sort((a, b) => a.start - b.start);

  const sessionsByDay = new Map<string, Session[]>();
  for (const session of sessions) {
    const key = localDayKey(session.start);
    const list = sessionsByDay.get(key) ?? [];
    list.push(session);
    sessionsByDay.set(key, list);
  }

  const effectiveTimeEvents = buildEffectiveTimeEvents(timeEvents, overrides);

  return {
    events: sortedByRecord,
    projects,
    projectById,
    sessions,
    sessionsByProject,
    sessionsByDay,
    activeByProject,
    effectiveTimeEvents,
    correctionsByTarget,
  };
}

function sumBreakMs(session: Session, now: number): number {
  let total = 0;
  for (const b of session.breaks) {
    const end = b.end ?? (session.active ? Math.max(now, b.start) : b.start);
    total += Math.max(0, end - b.start);
  }
  return total;
}

/** Compute live or final metrics for a session. Pure & deterministic for a given `now`. */
export function getSessionMetrics(session: Session, shiftMinutes: number, now: number): LiveMetrics {
  const shiftMs = Math.max(0, shiftMinutes * 60_000);

  if (session.end != null) {
    const grossMs = Math.max(0, session.end - session.start);
    const breakMs = sumBreakMs(session, session.end);
    const workedMs = Math.max(0, grossMs - breakMs);
    const overtimeMs = Math.max(0, workedMs - shiftMs);
    const remainingMs = Math.max(0, shiftMs - workedMs);
    return {
      grossMs,
      breakMs,
      workedMs,
      overtimeMs,
      remainingMs,
      onBreak: false,
      overtimeOn: overtimeMs > 0,
      projectedEnd: session.end,
    };
  }

  if (!session.active) {
    // Superseded incomplete session: compute up to the last known event time
    const lastBreak = session.breaks[session.breaks.length - 1];
    const cutoff = Math.max(session.start, lastBreak?.end ?? lastBreak?.start ?? session.start);
    const grossMs = Math.max(0, cutoff - session.start);
    const breakMs = sumBreakMs(session, cutoff);
    const workedMs = Math.max(0, grossMs - breakMs);
    const overtimeMs = Math.max(0, workedMs - shiftMs);
    return {
      grossMs,
      breakMs,
      workedMs,
      overtimeMs,
      remainingMs: Math.max(0, shiftMs - workedMs),
      onBreak: false,
      overtimeOn: overtimeMs > 0,
      projectedEnd: null,
    };
  }

  const current = Math.max(now, session.start);
  const openBreak = session.breaks.find((b) => b.end == null);
  const onBreak = Boolean(openBreak);
  // While on break, worked time is frozen at the break start
  const frozenAt = onBreak && openBreak ? Math.max(openBreak.start, session.start) : current;
  const grossMs = Math.max(0, current - session.start);
  const breakMs = sumBreakMs(session, current);
  const workedMs = Math.max(0, frozenAt - session.start - sumCompletedBreaks(session, frozenAt));
  const overtimeMs = Math.max(0, workedMs - shiftMs);
  const remainingMs = Math.max(0, shiftMs - workedMs);
  const projectedEnd = onBreak
    ? current + remainingMs
    : Math.max(current, session.start) + remainingMs + 0;

  return {
    grossMs,
    breakMs,
    workedMs,
    overtimeMs,
    remainingMs,
    onBreak,
    overtimeOn: overtimeMs > 0,
    projectedEnd,
  };
}

function sumCompletedBreaks(session: Session, beforeMs: number): number {
  let total = 0;
  for (const b of session.breaks) {
    if (b.end != null) {
      total += Math.max(0, Math.min(b.end, beforeMs) - b.start);
    }
  }
  return total;
}

export function getProjectTotals(
  projection: LedgerProjection,
  projectId: string,
  now: number
): { workedMs: number; breakMs: number; overtimeMs: number; sessionCount: number } {
  const project = projection.projectById.get(projectId);
  const shiftMinutes = project?.shiftMinutes ?? 480;
  const sessions = projection.sessionsByProject.get(projectId) ?? [];
  let workedMs = 0;
  let breakMs = 0;
  let overtimeMs = 0;
  for (const session of sessions) {
    const m = getSessionMetrics(session, shiftMinutes, now);
    workedMs += m.workedMs;
    breakMs += m.breakMs;
    overtimeMs += m.overtimeMs;
  }
  return { workedMs, breakMs, overtimeMs, sessionCount: sessions.length };
}

export function getDaySummary(
  projection: LedgerProjection,
  dayKey: string,
  now: number,
  filterProjectId?: string | null
): DaySummary {
  const raw = projection.sessionsByDay.get(dayKey) ?? [];
  const sessions = filterProjectId ? raw.filter((s) => s.projectId === filterProjectId) : raw;
  let workedMs = 0;
  let breakMs = 0;
  let overtimeMs = 0;
  let hasIncomplete = false;
  let hasActive = false;
  for (const session of sessions) {
    const project = projection.projectById.get(session.projectId);
    const m = getSessionMetrics(session, project?.shiftMinutes ?? 480, now);
    workedMs += m.workedMs;
    breakMs += m.breakMs;
    overtimeMs += m.overtimeMs;
    if (session.incomplete) hasIncomplete = true;
    if (session.active) hasActive = true;
  }
  return { dayKey, sessions, workedMs, breakMs, overtimeMs, hasIncomplete, hasActive };
}

/**
 * Audit entries relevant to a day: time events originally or effectively on that day,
 * plus every correction/void targeting them (and project events optionally excluded).
 */
export function getDayAuditEvents(
  events: LedgerEvent[],
  dayKey: string,
  filterProjectId?: string | null
): LedgerEvent[] {
  const projectEvents = events.filter((e) => !filterProjectId || e.projectId === filterProjectId);
  const { overrides } = resolveCorrections(projectEvents);

  const baseIds = new Set<string>();
  const included = new Set<string>();

  for (const event of projectEvents) {
    if (!isTimeEvent(event.type)) continue;
    const override = overrides.get(event.id);
    if (override?.kind === "voided") {
      // Voided entries still belong to the audit of their original day
      if (localDayKey(event.occurredAt) === dayKey) baseIds.add(event.id);
      continue;
    }
    const effectiveIso = override?.kind === "corrected" ? override.newIso : event.occurredAt;
    if (localDayKey(event.occurredAt) === dayKey || localDayKey(effectiveIso) === dayKey) {
      baseIds.add(event.id);
    }
  }

  const result: LedgerEvent[] = [];
  for (const event of projectEvents) {
    if (baseIds.has(event.id)) {
      included.add(event.id);
      result.push(event);
    }
  }
  for (const event of projectEvents) {
    if (isAuditOnlyEvent(event.type) && event.targetEventId && baseIds.has(event.targetEventId)) {
      included.add(event.id);
      result.push(event);
    }
  }
  // If a correction moved an event into this day, make sure the correction itself is included
  for (const event of projectEvents) {
    if (!isAuditOnlyEvent(event.type) || !event.targetEventId) continue;
    if (included.has(event.id)) continue;
    if (overrides.get(event.targetEventId)?.event.id === event.id) {
      const target = projectEvents.find((e) => e.id === event.targetEventId);
      if (target && localDayKey(target.occurredAt) === dayKey) result.push(event);
    }
  }

  return result.sort((a, b) => {
    const byRecorded = parseMs(b.recordedAt) - parseMs(a.recordedAt);
    if (byRecorded !== 0) return byRecorded;
    return b.id.localeCompare(a.id);
  });
}

export function getEventLabel(type: EventType): string {
  switch (type) {
    case "PROJECT_CREATED":
      return "Project created";
    case "PROJECT_UPDATED":
      return "Project updated";
    case "PROJECT_ARCHIVED":
      return "Project archived";
    case "PROJECT_RESTORED":
      return "Project restored";
    case "PUNCH_IN":
      return "Punch in";
    case "PUNCH_OUT":
      return "Punch out";
    case "BREAK_START":
      return "Break started";
    case "BREAK_END":
      return "Break ended";
    case "PUNCH_CORRECTED":
      return "Entry corrected";
    case "PUNCH_VOIDED":
      return "Entry voided";
  }
}
