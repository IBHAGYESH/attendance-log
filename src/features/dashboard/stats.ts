import { getSessionMetrics } from "@/domain/ledger";
import type { LedgerProjection, Project, Session } from "@/domain/types";
import { localDayKey } from "@/domain/time";

export interface RangeTotals {
  workedMs: number;
  breakMs: number;
  overtimeMs: number;
  sessionCount: number;
}

export function getSessionDuration(session: Session, projection: LedgerProjection, now: number) {
  const project = projection.projectById.get(session.projectId);
  return getSessionMetrics(session, project?.shiftMinutes ?? 480, now);
}

export function computeRangeTotals(
  projection: LedgerProjection,
  fromMs: number,
  toMs: number,
  now: number
): RangeTotals {
  let workedMs = 0;
  let breakMs = 0;
  let overtimeMs = 0;
  let sessionCount = 0;
  for (const session of projection.sessions) {
    if (session.start < fromMs || session.start > toMs) continue;
    const metrics = getSessionDuration(session, projection, now);
    workedMs += metrics.workedMs;
    breakMs += metrics.breakMs;
    overtimeMs += metrics.overtimeMs;
    sessionCount += 1;
  }
  return { workedMs, breakMs, overtimeMs, sessionCount };
}

export interface DailySeriesPoint {
  dayKey: string;
  label: string;
  totalHours: number;
  overtimeHours: number;
  breakHours: number;
  byProject: Record<string, number>;
}

export function buildDailySeries(
  projection: LedgerProjection,
  dayKeys: string[],
  projects: Project[],
  now: number
): DailySeriesPoint[] {
  return dayKeys.map((dayKey) => {
    const sessions = projection.sessionsByDay.get(dayKey) ?? [];
    const byProject: Record<string, number> = {};
    let totalMs = 0;
    let overtimeMs = 0;
    let breakMs = 0;
    for (const session of sessions) {
      const metrics = getSessionDuration(session, projection, now);
      if (!projects.some((p) => p.id === session.projectId)) continue;
      totalMs += metrics.workedMs;
      overtimeMs += metrics.overtimeMs;
      breakMs += metrics.breakMs;
      byProject[session.projectId] = (byProject[session.projectId] ?? 0) + metrics.workedMs / 3_600_000;
    }
    const date = new Date(`${dayKey}T12:00:00`);
    return {
      dayKey,
      label: date.toLocaleDateString([], { weekday: "short", day: "numeric" }),
      totalHours: Math.round((totalMs / 3_600_000) * 100) / 100,
      overtimeHours: Math.round((overtimeMs / 3_600_000) * 100) / 100,
      breakHours: Math.round((breakMs / 3_600_000) * 100) / 100,
      byProject,
    };
  });
}

export interface ProjectShare {
  project: Project;
  workedMs: number;
  overtimeMs: number;
}

export function computeProjectShares(
  projection: LedgerProjection,
  fromMs: number,
  toMs: number,
  now: number
): ProjectShare[] {
  const map = new Map<string, { workedMs: number; overtimeMs: number }>();
  for (const session of projection.sessions) {
    if (session.start < fromMs || session.start > toMs) continue;
    const project = projection.projectById.get(session.projectId);
    if (!project) continue;
    const metrics = getSessionDuration(session, projection, now);
    const existing = map.get(project.id) ?? { workedMs: 0, overtimeMs: 0 };
    existing.workedMs += metrics.workedMs;
    existing.overtimeMs += metrics.overtimeMs;
    map.set(project.id, existing);
  }
  return [...map.entries()]
    .map(([id, value]) => ({
      project: projection.projectById.get(id)!,
      ...value,
    }))
    .filter((item) => item.workedMs > 0)
    .sort((a, b) => b.workedMs - a.workedMs);
}

export function lastNDayKeys(days: number, now: number): string[] {
  const keys: string[] = [];
  const end = new Date(now);
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(end);
    d.setDate(end.getDate() - i);
    keys.push(localDayKey(d));
  }
  return keys;
}

export function startOfWeekMs(now: number): number {
  const d = new Date(now);
  const day = d.getDay();
  const diff = day === 0 ? 6 : day - 1; // Monday start
  d.setDate(d.getDate() - diff);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfMonthMs(now: number): number {
  const d = new Date(now);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function startOfTodayMs(now: number): number {
  const d = new Date(now);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
