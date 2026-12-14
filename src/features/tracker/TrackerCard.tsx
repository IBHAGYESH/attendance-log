import { useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertTriangle,
  CalendarClock,
  Coffee,
  History,
  Pause,
  Play,
  Square,
  Timer as TimerIcon,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/misc";
import { recordPunch } from "@/db/ledgerRepository";
import { getSessionMetrics } from "@/domain/ledger";
import { formatClock, formatDuration, formatTime, localDayKey } from "@/domain/time";
import type { LedgerProjection, LiveMetrics, Project, Session } from "@/domain/types";
import { describeSchedule, describeShift } from "@/features/projects/projectUtils";
import { getErrorMessage, cn } from "@/lib/utils";

type ActionType = "PUNCH_IN" | "PUNCH_OUT" | "BREAK_START" | "BREAK_END";

export function TrackerCard({
  project,
  projection,
  now,
}: {
  project: Project;
  projection: LedgerProjection;
  now: number;
}) {
  const [pending, setPending] = useState<ActionType | null>(null);
  const active = projection.activeByProject.get(project.id) ?? null;
  const metrics: LiveMetrics | null = active
    ? getSessionMetrics(active, project.shiftMinutes, now)
    : null;

  const projectSessions = projection.sessionsByProject.get(project.id) ?? [];
  const staleIncomplete = !active
    ? [...projectSessions].reverse().find((s) => s.incomplete)
    : [...projectSessions].reverse().find((s) => s.incomplete && s.id !== active.id);
  const lastSession: Session | undefined = projectSessions[projectSessions.length - 1];

  const shiftMs = project.shiftMinutes * 60_000;
  const workedMs = metrics?.workedMs ?? 0;
  const progress = shiftMs > 0 ? Math.min(100, (workedMs / shiftMs) * 100) : 0;
  const overtimeOn = Boolean(metrics?.overtimeOn);
  const onBreak = Boolean(active && metrics?.onBreak);

  const openBreak = active?.breaks.find((b) => b.end == null);
  const currentBreakMs = openBreak && active ? Math.max(0, now - openBreak.start) : 0;

  const doAction = async (type: ActionType) => {
    setPending(type);
    try {
      await recordPunch(project.id, type, "timer");
      const labels: Record<ActionType, string> = {
        PUNCH_IN: "Shift started",
        PUNCH_OUT: "Shift ended",
        BREAK_START: "Break started",
        BREAK_END: "Break ended",
      };
      toast.success(`${labels[type]} — ${project.name}`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setPending(null);
    }
  };

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute inset-x-0 top-0 h-1" style={{ backgroundColor: project.color }} />
      <CardContent className="p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white shadow-md"
              style={{ backgroundColor: project.color, boxShadow: `0 8px 22px ${project.color}40` }}
            >
              {project.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-semibold tracking-tight sm:text-lg">
                {project.name}
              </h3>
              <p className="truncate text-xs text-muted-foreground">
                {describeShift(project.shiftMinutes)} shift · {describeSchedule(project)}
              </p>
            </div>
          </div>
          {active ? (
            onBreak ? (
              <Badge variant="warning">
                <Coffee className="size-3" />
                On break
              </Badge>
            ) : overtimeOn ? (
              <Badge variant="destructive">
                <AlertTriangle className="size-3" />
                Overtime
              </Badge>
            ) : (
              <Badge variant="live">
                <span className="size-1.5 rounded-full bg-success live-dot" />
                Working
              </Badge>
            )
          ) : (
            <Badge variant="muted">Idle</Badge>
          )}
        </div>

        {/* Timer */}
        <div className="mt-6 text-center">
          <div className="text-[0.68rem] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            {active
              ? onBreak
                ? "Worked time (paused)"
                : overtimeOn
                  ? "Worked time · overtime running"
                  : "Worked time · current session"
              : "Ready to track"}
          </div>
          <div
            className={cn(
              "mt-1.5 font-display text-4xl font-bold tracking-tight tabular-nums sm:text-5xl",
              overtimeOn && !onBreak && "text-warning",
              onBreak && "text-muted-foreground"
            )}
          >
            {formatClock(workedMs)}
          </div>
          {active && metrics ? (
            <div className="mt-1.5 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <TimerIcon className="size-3.5" />
                Since {formatTime(active.start)}
              </span>
              {metrics.overtimeOn ? (
                <span className="font-semibold text-warning">
                  +{formatClock(metrics.overtimeMs)} overtime
                </span>
              ) : (
                <span>{formatClock(metrics.remainingMs)} remaining</span>
              )}
              {onBreak && (
                <span className="font-semibold text-warning">
                  Break {formatClock(currentBreakMs)}
                </span>
              )}
            </div>
          ) : lastSession ? (
            <div className="mt-1.5 text-xs text-muted-foreground">
              Last session {new Date(lastSession.start).toLocaleDateString([], { month: "short", day: "numeric" })}
              {lastSession.end ? ` · ${formatDuration(getSessionMetrics(lastSession, project.shiftMinutes, now).workedMs)}` : ""}
            </div>
          ) : (
            <div className="mt-1.5 text-xs text-muted-foreground">
              Start the timer to begin your shift.
            </div>
          )}
        </div>

        {/* Progress */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-[0.7rem] font-medium text-muted-foreground">
            <span>Shift progress</span>
            <span className="tabular-nums">
              {formatDuration(Math.min(workedMs, shiftMs), { compact: true })} /{" "}
              {formatDuration(shiftMs, { compact: true })}
            </span>
          </div>
          <Progress
            value={progress}
            className="h-2.5"
            indicatorClassName={cn(
              "bg-gradient-to-r",
              overtimeOn
                ? "from-amber-500 to-rose-500"
                : onBreak
                  ? "from-slate-400 to-slate-500"
                  : "from-indigo-500 to-violet-500"
            )}
          />
        </div>

        {active && metrics && (
          <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl border border-border/70 bg-muted/40 p-3 text-xs">
            <div>
              <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">
                Projected end
              </div>
              <div className="mt-0.5 font-semibold tabular-nums">
                {metrics.overtimeOn ? "In overtime" : formatTime(metrics.projectedEnd)}
              </div>
            </div>
            <div>
              <div className="text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">
                Break today
              </div>
              <div className="mt-0.5 font-semibold tabular-nums">{formatDuration(metrics.breakMs)}</div>
            </div>
          </div>
        )}

        {staleIncomplete && (
          <Link
            to={`/calendar?date=${localDayKey(staleIncomplete.start)}&project=${project.id}`}
            className="mt-4 flex items-start gap-2 rounded-xl border border-warning/30 bg-warning/10 px-3 py-2.5 text-xs text-warning transition-colors hover:bg-warning/15"
          >
            <AlertTriangle className="mt-0.5 size-4 shrink-0" />
            <span>
              Missing punch-out on{" "}
              <span className="font-semibold">
                {new Date(staleIncomplete.start).toLocaleDateString([], { month: "short", day: "numeric" })}
              </span>
              . Open the calendar to add or correct it.
            </span>
          </Link>
        )}

        {/* Controls */}
        <div className="mt-5 space-y-2">
          {!active ? (
            <Button
              className="h-11 w-full bg-success text-white shadow-md shadow-success/20 hover:bg-success/90"
              onClick={() => doAction("PUNCH_IN")}
              disabled={pending !== null}
            >
              <Play className="size-4 fill-current" />
              {pending === "PUNCH_IN" ? "Starting…" : "Start shift"}
            </Button>
          ) : onBreak ? (
            <div className="grid grid-cols-2 gap-2">
              <Button
                className="h-11"
                onClick={() => doAction("BREAK_END")}
                disabled={pending !== null}
              >
                <Play className="size-4 fill-current" />
                {pending === "BREAK_END" ? "Resuming…" : "End break"}
              </Button>
              <Button
                variant="outline"
                className="h-11"
                onClick={() => doAction("PUNCH_OUT")}
                disabled={pending !== null}
              >
                <Square className="size-4 fill-current" />
                {pending === "PUNCH_OUT" ? "Ending…" : "End shift"}
              </Button>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                className="h-11"
                onClick={() => doAction("BREAK_START")}
                disabled={pending !== null}
              >
                <Pause className="size-4" />
                {pending === "BREAK_START" ? "Pausing…" : "Take a break"}
              </Button>
              <Button
                variant="destructive"
                className="h-11"
                onClick={() => doAction("PUNCH_OUT")}
                disabled={pending !== null}
              >
                <Square className="size-4 fill-current" />
                {pending === "PUNCH_OUT" ? "Ending…" : "Punch out"}
              </Button>
            </div>
          )}
          <div className="flex items-center justify-center gap-4 pt-1 text-xs text-muted-foreground">
            <Link
              to={`/calendar?project=${project.id}`}
              className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 transition-colors hover:bg-accent hover:text-foreground"
            >
              <History className="size-3.5" />
              View history
            </Link>
            {project.schedule && (
              <span className="inline-flex items-center gap-1.5">
                <CalendarClock className="size-3.5" />
                {project.schedule.startTime}
              </span>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
