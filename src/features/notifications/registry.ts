import type { LiveMetrics, Project, Session } from "@/domain/types";
import { formatDuration, localDayKey, scheduledStartForDay } from "@/domain/time";

export interface NotificationParamDef {
  key: string;
  label: string;
  description?: string;
  defaultValue: number;
  min: number;
  max: number;
  step?: number;
  suffix?: string;
}

export interface NotificationContext {
  now: number;
  project: Project;
  /** The currently active (open) session for this project, if any */
  session: Session | null;
  /** Live metrics for the active session */
  metrics: LiveMetrics | null;
}

export interface NotificationMessage {
  title: string;
  body: string;
  dedupeKey: string;
  tag?: string;
  url?: string;
}

export interface NotificationDefinition {
  id: string;
  title: string;
  description: string;
  defaultEnabled: boolean;
  params?: NotificationParamDef[];
  evaluate(ctx: NotificationContext, params: Record<string, number>): NotificationMessage | null;
}

const shiftStartingSoon: NotificationDefinition = {
  id: "shift-starting-soon",
  title: "Shift about to start",
  description:
    "Reminds you before a scheduled shift begins. Requires a weekly schedule on the project.",
  defaultEnabled: true,
  params: [
    {
      key: "leadMinutes",
      label: "Notify before",
      defaultValue: 15,
      min: 1,
      max: 180,
      suffix: "min",
    },
  ],
  evaluate({ now, project, session }, params) {
    if (session) return null;
    const leadMinutes = params.leadMinutes ?? 15;
    const start = scheduledStartForDay(project.schedule, new Date(now));
    if (start == null) return null;
    const diff = start - now;
    if (diff <= 0 || diff > leadMinutes * 60_000) return null;
    return {
      title: `${project.name} starts soon`,
      body: `Your shift starts in ${Math.max(1, Math.ceil(diff / 60_000))} minute(s).`,
      dedupeKey: `shift-start:${project.id}:${localDayKey(start)}:${start}`,
      tag: `shift-start-${project.id}`,
      url: "/track",
    };
  },
};

const shiftEndingSoon: NotificationDefinition = {
  id: "shift-ending-soon",
  title: "Shift about to end",
  description:
    "Reminds you when the configured shift duration for an active project is nearly complete.",
  defaultEnabled: true,
  params: [
    {
      key: "leadMinutes",
      label: "Notify before",
      defaultValue: 10,
      min: 1,
      max: 120,
      suffix: "min",
    },
  ],
  evaluate({ project, session, metrics }, params) {
    if (!session || !session.active || !metrics) return null;
    const leadMs = (params.leadMinutes ?? 10) * 60_000;
    if (metrics.overtimeOn || metrics.remainingMs <= 0) return null;
    if (metrics.remainingMs > leadMs) return null;
    return {
      title: `${project.name} shift ending soon`,
      body: `About ${Math.max(1, Math.ceil(metrics.remainingMs / 60_000))} minute(s) of regular shift time remaining.`,
      dedupeKey: `shift-end:${session.id}`,
      tag: `shift-end-${session.id}`,
      url: "/track",
    };
  },
};

const overtimeStarted: NotificationDefinition = {
  id: "overtime-started",
  title: "Overtime started",
  description: "Notifies you the moment your worked time crosses the configured shift duration.",
  defaultEnabled: true,
  evaluate({ project, session, metrics }) {
    if (!session || !session.active || !metrics) return null;
    if (!metrics.overtimeOn) return null;
    return {
      title: `${project.name}: overtime started`,
      body: `You have completed your ${project.shiftMinutes}-minute shift. Overtime is now being tracked.`,
      dedupeKey: `overtime-start:${session.id}`,
      tag: `overtime-start-${session.id}`,
      url: "/track",
    };
  },
};

const overtimeHourly: NotificationDefinition = {
  id: "overtime-hourly",
  title: "Hourly overtime reminder",
  description: "Repeats every hour while overtime is still running so you never lose track.",
  defaultEnabled: true,
  params: [
    {
      key: "intervalMinutes",
      label: "Remind every",
      description: "Default is every 60 minutes of overtime.",
      defaultValue: 60,
      min: 15,
      max: 240,
      step: 15,
      suffix: "min",
    },
  ],
  evaluate({ project, session, metrics }, params) {
    if (!session || !session.active || !metrics) return null;
    if (metrics.overtimeMs <= 0) return null;
    const intervalMs = (params.intervalMinutes ?? 60) * 60_000;
    const bucket = Math.floor(metrics.overtimeMs / intervalMs);
    if (bucket < 1) return null;
    return {
      title: `${project.name}: overtime still running`,
      body: `${formatDuration(metrics.overtimeMs)} into overtime and still tracking. Remember to punch out when you finish.`,
      dedupeKey: `overtime-tick:${session.id}:${bucket}`,
      tag: `overtime-tick-${session.id}`,
      url: "/track",
    };
  },
};

/** Add new notification types here — the settings UI is generated from this list automatically. */
export const notificationDefinitions: NotificationDefinition[] = [
  shiftStartingSoon,
  shiftEndingSoon,
  overtimeStarted,
  overtimeHourly,
];

export function getNotificationDefinition(id: string): NotificationDefinition | undefined {
  return notificationDefinitions.find((definition) => definition.id === id);
}
