import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CalendarDays,
  Coffee,
  FileClock,
  History,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Timer,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { getDayAuditEvents, getDaySummary, getEventLabel, getSessionMetrics } from "@/domain/ledger";
import {
  combineDayAndTime,
  formatClock,
  formatDateTime,
  formatDuration,
  formatLongDate,
  formatTime,
  localDayKey,
  toDateTimeLocalValue,
} from "@/domain/time";
import type { LedgerEvent, Project, Session } from "@/domain/types";
import { useLedger } from "@/hooks/useLedger";
import { useNow } from "@/hooks/useNow";
import { cn } from "@/lib/utils";
import {
  CorrectionDialog,
  ManualSessionDialog,
  PunchDialog,
  VoidDialog,
} from "./EntryDialogs";

type EntryDialogState =
  | {
      kind: "punch";
      projectId?: string;
      type?: "PUNCH_IN" | "PUNCH_OUT" | "BREAK_START" | "BREAK_END";
      defaultDate: string;
    }
  | { kind: "manual" }
  | { kind: "correct"; target: LedgerEvent; effectiveIso: string }
  | { kind: "void"; target: LedgerEvent }
  | null;

function sourceOf(event: LedgerEvent): "manual" | "import" | "timer" {
  const source = (event.payload as { source?: string } | undefined)?.source;
  if (source === "manual") return "manual";
  if (source === "import" || event.importedFrom) return "import";
  return "timer";
}

function SourceBadge({ event }: { event: LedgerEvent }) {
  const source = sourceOf(event);
  if (source === "manual") return <Badge variant="warning">Manual</Badge>;
  if (source === "import") return <Badge variant="muted">Legacy import</Badge>;
  return <Badge variant="outline">Timer</Badge>;
}

function timeInDayContext(iso: string, dayKey: string): string {
  return localDayKey(iso) === dayKey ? formatTime(new Date(iso).getTime()) : formatDateTime(iso);
}

export function DayDetailDialog({
  open,
  onOpenChange,
  dayKey,
  projectFilter,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  dayKey: string;
  projectFilter: string | null;
}) {
  const { projection } = useLedger();
  const now = useNow();
  const [tab, setTab] = useState("entries");
  const [dialog, setDialog] = useState<EntryDialogState>(null);

  useEffect(() => {
    if (open) {
      setTab("entries");
      setDialog(null);
    }
  }, [open, dayKey]);

  const sessions = useMemo(() => {
    const raw = projection.sessionsByDay.get(dayKey) ?? [];
    return projectFilter ? raw.filter((s) => s.projectId === projectFilter) : raw;
  }, [projection, dayKey, projectFilter]);

  const summary = useMemo(
    () => getDaySummary(projection, dayKey, now, projectFilter),
    [projection, dayKey, now, projectFilter]
  );
  const auditEvents = useMemo(
    () => getDayAuditEvents(projection.events, dayKey, projectFilter),
    [projection.events, dayKey, projectFilter]
  );
  const effectiveById = useMemo(() => {
    const map = new Map<string, (typeof projection.effectiveTimeEvents)[number]>();
    for (const item of projection.effectiveTimeEvents) map.set(item.event.id, item);
    return map;
  }, [projection.effectiveTimeEvents]);

  const activeProjects = projection.projects.filter((p) => !p.archived);
  const allProjects = projection.projects;
  const isToday = dayKey === localDayKey(now);

  const defaultPunchDate = () =>
    isToday
      ? toDateTimeLocalValue(now)
      : toDateTimeLocalValue(combineDayAndTime(dayKey, "17:00"));

  const defaultSessionIn = toDateTimeLocalValue(combineDayAndTime(dayKey, "09:00"));
  const defaultSessionOut = toDateTimeLocalValue(combineDayAndTime(dayKey, isToday ? "17:00" : "17:00"));

  const openMissingOut = (session: Session) => {
    const project = projection.projectById.get(session.projectId);
    const suggested = session.start + Math.max(1, project?.shiftMinutes ?? 480) * 60_000;
    const fallback = isToday && now > suggested ? now : suggested;
    setDialog({
      kind: "punch",
      projectId: session.projectId,
      type: "PUNCH_OUT",
      defaultDate: toDateTimeLocalValue(fallback),
    });
  };

  const openCorrect = (event: LedgerEvent) => {
    const effective = effectiveById.get(event.id);
    setDialog({
      kind: "correct",
      target: event,
      effectiveIso: effective?.effectiveIso ?? event.occurredAt,
    });
  };

  const renderEventRow = ({
    icon,
    iconClass,
    label,
    event,
    eventOrNull,
    fallbackTime,
    timeIso,
  }: {
    icon: React.ReactNode;
    iconClass: string;
    label: string;
    eventOrNull?: LedgerEvent | null;
    fallbackTime?: number | null;
    event?: LedgerEvent;
    timeIso?: string;
  }) => {
    const effective = event ? effectiveById.get(event.id) : undefined;
    const iso = timeIso ?? effective?.effectiveIso ?? event?.occurredAt;
    const corrected = Boolean(effective?.corrected);
    const correctionCount = event ? projection.correctionsByTarget.get(event.id)?.length ?? 0 : 0;

    return (
      <div className="flex items-center gap-3 rounded-xl px-2 py-2 transition-colors hover:bg-muted/50">
        <div className={cn("flex size-8 shrink-0 items-center justify-center rounded-lg", iconClass)}>
          {icon}
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold">{label}</span>
            {event && <SourceBadge event={event} />}
            {corrected && (
              <Badge variant="default" title={`${correctionCount} correction event(s) in the ledger`}>
                Corrected
              </Badge>
            )}
          </div>
          <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2 text-xs text-muted-foreground">
            {iso ? (
              <span className="font-display text-sm font-semibold text-foreground tabular-nums">
                {timeInDayContext(iso, dayKey)}
              </span>
            ) : fallbackTime != null ? (
              <span className="font-display text-sm font-semibold text-foreground tabular-nums">
                {formatTime(fallbackTime)}
              </span>
            ) : (
              <span className="font-medium">—</span>
            )}
            {corrected && event && (
              <span className="line-through decoration-muted-foreground/60">
                was {timeInDayContext(event.occurredAt, dayKey)}
              </span>
            )}
            {event && (
              <span className="text-[0.68rem]">
                {event.type === "PUNCH_IN" || event.type === "PUNCH_OUT" ? "" : ""}
              </span>
            )}
          </div>
        </div>
        {event && eventOrNull !== null && (
          <div className="flex shrink-0 items-center gap-1">
            <Button
              size="icon-sm"
              variant="ghost"
              title="Correct time"
              aria-label={`Correct ${label}`}
              onClick={() => openCorrect(event)}
            >
              <Pencil className="size-3.5" />
            </Button>
            <Button
              size="icon-sm"
              variant="ghost"
              title="Void entry"
              aria-label={`Void ${label}`}
              className="text-muted-foreground hover:text-destructive"
              onClick={() => setDialog({ kind: "void", target: event })}
            >
              <Ban className="size-3.5" />
            </Button>
          </div>
        )}
      </div>
    );
  };

  const renderSession = (session: Session) => {
    const project = projection.projectById.get(session.projectId);
    const projectName = project?.name ?? "Unknown project";
    const shiftMinutes = project?.shiftMinutes ?? 480;
    const metrics = getSessionMetrics(session, shiftMinutes, now);
    const openBreak = session.breaks.find((b) => b.end == null);

    return (
      <div key={session.id} className="rounded-2xl border border-border bg-card p-4">
        <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              className="size-3 shrink-0 rounded-full"
              style={{ backgroundColor: project?.color ?? "#6366f1" }}
            />
            <div className="min-w-0">
              <div className="truncate text-sm font-semibold">{projectName}</div>
              <div className="text-[0.7rem] text-muted-foreground">
                Shift {formatDuration(shiftMinutes * 60_000, { compact: true })} ·{" "}
                {session.start ? `started ${formatTime(session.start)}` : ""}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {session.active && !session.onBreak && (
              <Badge variant="live">
                <span className="size-1.5 rounded-full bg-success live-dot" />
                Running
              </Badge>
            )}
            {session.active && session.onBreak && (
              <Badge variant="warning">
                <Coffee className="size-3" />
                On break
              </Badge>
            )}
            {!session.active && session.incomplete && (
              <Badge variant="destructive">
                <AlertTriangle className="size-3" />
                Missing punch-out
              </Badge>
            )}
            {metrics.overtimeOn && (
              <Badge variant="warning">+{formatDuration(metrics.overtimeMs)} OT</Badge>
            )}
          </div>
        </div>

        <div className="mb-3 grid grid-cols-3 gap-2 rounded-xl bg-muted/50 px-3 py-2 text-center">
          <div>
            <div className="font-display text-sm font-bold tabular-nums">
              {formatDuration(metrics.workedMs)}
            </div>
            <div className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Worked
            </div>
          </div>
          <div>
            <div className="font-display text-sm font-bold tabular-nums">
              {formatDuration(metrics.breakMs)}
            </div>
            <div className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Break
            </div>
          </div>
          <div>
            <div
              className={cn(
                "font-display text-sm font-bold tabular-nums",
                metrics.overtimeOn && "text-warning"
              )}
            >
              {formatDuration(metrics.overtimeMs)}
            </div>
            <div className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Overtime
            </div>
          </div>
        </div>

        <div className="divide-y divide-border/60">
          {renderEventRow({
            icon: <LogIn className="size-4" />,
            iconClass: "bg-success/12 text-success",
            label: "Punch in",
            event: session.inEvent,
          })}

          <div className="py-1">
            {session.breaks.length === 0 ? (
              <div className="flex items-center gap-3 px-2 py-2 text-xs text-muted-foreground">
                <div className="flex size-8 items-center justify-center rounded-lg bg-muted text-muted-foreground">
                  <Coffee className="size-4" />
                </div>
                No breaks recorded
              </div>
            ) : (
              session.breaks.map((breakSeg, index) => (
                <div key={breakSeg.startEventId} className="pl-4">
                  <div className="border-l-2 border-border pl-2">
                    {renderEventRow({
                      icon: <Coffee className="size-4" />,
                      iconClass: "bg-warning/12 text-warning",
                      label: `Break ${index + 1} start`,
                      event: breakSeg.startEvent,
                    })}
                    {breakSeg.endEvent ? (
                      renderEventRow({
                        icon: <Coffee className="size-4" />,
                        iconClass: "bg-muted text-muted-foreground",
                        label: `Break ${index + 1} end`,
                        event: breakSeg.endEvent,
                      })
                    ) : breakSeg.end != null ? (
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-muted-foreground">
                        <span className="font-display font-semibold tabular-nums text-foreground">
                          {formatTime(breakSeg.end)}
                        </span>
                        Break auto-ended when the shift punched out
                      </div>
                    ) : (
                      <div className="flex items-center gap-2 rounded-xl px-3 py-2 text-xs text-warning">
                        <span className="size-1.5 rounded-full bg-warning live-dot" />
                        Break {openBreak ? formatClock(Math.max(0, now - breakSeg.start)) : ""} ongoing
                      </div>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>

          {session.outEvent ? (
            renderEventRow({
              icon: <LogOut className="size-4" />,
              iconClass: "bg-destructive/10 text-destructive",
              label: "Punch out",
              event: session.outEvent,
            })
          ) : session.active ? (
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 py-2.5 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-2">
                <Timer className="size-4" />
                Still tracking — punch out from the Track page when done.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-dashed border-warning/40 bg-warning/8 px-3 py-2.5">
              <span className="inline-flex items-center gap-2 text-xs font-medium text-warning">
                <AlertTriangle className="size-4" />
                Missing punch-out
              </span>
              <Button size="sm" variant="outline" onClick={() => openMissingOut(session)}>
                <Plus className="size-3.5" />
                Add punch-out
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  };

  const renderAuditEntry = (event: LedgerEvent) => {
    const project = projection.projectById.get(event.projectId);
    const target = event.targetEventId
      ? projection.events.find((e) => e.id === event.targetEventId)
      : undefined;
    const isCorrection = event.type === "PUNCH_CORRECTED";
    const isVoid = event.type === "PUNCH_VOIDED";
    const newIso = isCorrection
      ? (event.payload as unknown as { newOccurredAt?: string }).newOccurredAt
      : undefined;
    const targetLabel = target ? getEventLabel(target.type) : "entry";
    const source = sourceOf(event);

    return (
      <li key={event.id} className="relative pl-7">
        <span
          className={cn(
            "absolute left-0 top-1 flex size-5 items-center justify-center rounded-full ring-4 ring-card",
            isVoid
              ? "bg-destructive/15 text-destructive"
              : isCorrection
                ? "bg-primary/15 text-primary"
                : event.importedFrom
                  ? "bg-muted text-muted-foreground"
                  : "bg-success/15 text-success"
          )}
        >
          {isVoid ? (
            <Ban className="size-3" />
          ) : isCorrection ? (
            <Pencil className="size-3" />
          ) : (
            <FileClock className="size-3" />
          )}
        </span>
        <div className="rounded-xl border border-border bg-card p-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-xs font-semibold">{getEventLabel(event.type)}</span>
              <span className="text-[0.7rem] text-muted-foreground">
                · {project?.name ?? "Unknown project"}
              </span>
              {!isCorrection && !isVoid && <SourceBadge event={event} />}
              {isCorrection && <Badge variant="default">Correction</Badge>}
              {isVoid && <Badge variant="destructive">Voided</Badge>}
            </div>
            <span className="text-[0.68rem] tabular-nums text-muted-foreground">
              Recorded {formatDateTime(event.recordedAt)}
            </span>
          </div>

          <div className="mt-2 text-xs">
            {isCorrection && target ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground">{targetLabel}:</span>
                <span className="line-through decoration-muted-foreground/60">
                  {formatTime(new Date(target.occurredAt).getTime())}
                </span>
                <span className="text-muted-foreground">→</span>
                <span className="font-semibold">
                  {newIso ? formatDateTime(newIso) : "—"}
                </span>
              </div>
            ) : isVoid && target ? (
              <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                <span>{targetLabel} originally at</span>
                <span className="line-through">{formatDateTime(target.occurredAt)}</span>
                <span>is excluded from totals.</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-muted-foreground">Effective time:</span>
                <span className="font-semibold">{formatDateTime(event.occurredAt)}</span>
              </div>
            )}
          </div>

          {event.comment && (
            <div className="mt-2 rounded-lg bg-muted/60 px-2.5 py-2 text-xs italic leading-relaxed">
              “{event.comment}”
            </div>
          )}

          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.65rem] text-muted-foreground">
            <span>Source: {source === "import" ? "legacy import" : source}</span>
            <span>Device: {event.deviceId.slice(0, 8)}</span>
            <span>Event ID: {event.id.slice(0, 8)}</span>
            {event.importedFrom && <span>Imported from {event.importedFrom}</span>}
          </div>
        </div>
      </li>
    );
  };

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-3xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CalendarDays className="size-5 text-primary" />
              {formatLongDate(combineDayAndTime(dayKey, "12:00"))}
            </DialogTitle>
            <DialogDescription>
              Detailed punches, breaks, corrections and the complete audit trail for this day.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2.5">
              <div className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
                Worked
              </div>
              <div className="mt-0.5 font-display text-base font-bold tabular-nums">
                {formatDuration(summary.workedMs)}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2.5">
              <div className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
                Breaks
              </div>
              <div className="mt-0.5 font-display text-base font-bold tabular-nums">
                {formatDuration(summary.breakMs)}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2.5">
              <div className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
                Overtime
              </div>
              <div
                className={cn(
                  "mt-0.5 font-display text-base font-bold tabular-nums",
                  summary.overtimeMs > 0 && "text-warning"
                )}
              >
                {formatDuration(summary.overtimeMs)}
              </div>
            </div>
            <div className="rounded-xl border border-border bg-muted/40 px-3 py-2.5">
              <div className="text-[0.62rem] font-semibold uppercase tracking-wider text-muted-foreground">
                Entries
              </div>
              <div className="mt-0.5 font-display text-base font-bold tabular-nums">
                {summary.sessions.length}
              </div>
            </div>
          </div>

          <Tabs value={tab} onValueChange={setTab}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <TabsList>
                <TabsTrigger value="entries">
                  <Timer className="size-3.5" />
                  Entries
                </TabsTrigger>
                <TabsTrigger value="history">
                  <History className="size-3.5" />
                  Audit history
                  {auditEvents.length > 0 && (
                    <span className="ml-0.5 rounded-full bg-background/70 px-1.5 text-[0.65rem] tabular-nums">
                      {auditEvents.length}
                    </span>
                  )}
                </TabsTrigger>
              </TabsList>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setDialog({
                      kind: "punch",
                      projectId: projectFilter ?? undefined,
                      defaultDate: defaultPunchDate(),
                    })
                  }
                >
                  <Plus className="size-3.5" />
                  Add missing punch
                </Button>
                <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "manual" })}>
                  <Plus className="size-3.5" />
                  Add manual session
                </Button>
              </div>
            </div>

            <TabsContent value="entries" className="space-y-3">
              {sessions.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border px-6 py-10 text-center">
                  <div className="mb-3 flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                    <Timer className="size-5" />
                  </div>
                  <h3 className="font-display text-sm font-semibold">No entries for this day</h3>
                  <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                    Did you forget to track? Add a missing punch or a complete manual session. A
                    comment is required and everything is recorded in the ledger.
                  </p>
                  <div className="mt-4 flex flex-wrap justify-center gap-2">
                    <Button
                      size="sm"
                      onClick={() =>
                        setDialog({
                          kind: "punch",
                          projectId: projectFilter ?? undefined,
                          defaultDate: defaultPunchDate(),
                        })
                      }
                    >
                      <Plus className="size-3.5" />
                      Add missing punch
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => setDialog({ kind: "manual" })}>
                      Add manual session
                    </Button>
                  </div>
                </div>
              ) : (
                sessions.map(renderSession)
              )}
            </TabsContent>

            <TabsContent value="history">
              {auditEvents.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border px-6 py-10 text-center text-sm text-muted-foreground">
                  No ledger events for this day yet.
                </div>
              ) : (
                <>
                  <p className="mb-3 rounded-xl bg-muted/50 px-3 py-2 text-xs text-muted-foreground">
                    Every entry is append-only. Corrections and voids appear as new events with the
                    original entry preserved below.
                  </p>
                  <ol className="space-y-3 border-l border-border/0">
                    {auditEvents.map(renderAuditEntry)}
                  </ol>
                </>
              )}
            </TabsContent>
          </Tabs>
        </DialogContent>
      </Dialog>

      {dialog?.kind === "punch" && activeProjects.length > 0 && (
        <PunchDialog
          open
          onOpenChange={(next) => !next && setDialog(null)}
          projects={activeProjects}
          defaultProjectId={dialog.projectId ?? projectFilter ?? undefined}
          defaultType={dialog.type}
          defaultDate={dialog.defaultDate}
        />
      )}

      {dialog?.kind === "manual" && activeProjects.length > 0 && (
        <ManualSessionDialog
          open
          onOpenChange={(next) => !next && setDialog(null)}
          projects={activeProjects}
          defaultProjectId={projectFilter ?? sessions[0]?.projectId ?? undefined}
          defaultIn={defaultSessionIn}
          defaultOut={defaultSessionOut}
        />
      )}

      {dialog?.kind === "correct" && (
        <CorrectionDialog
          open
          onOpenChange={(next) => !next && setDialog(null)}
          target={dialog.target}
          currentEffectiveIso={dialog.effectiveIso}
          projectName={projection.projectById.get(dialog.target.projectId)?.name ?? "Unknown project"}
        />
      )}

      {dialog?.kind === "void" && (
        <VoidDialog
          open
          onOpenChange={(next) => !next && setDialog(null)}
          target={dialog.target}
          projectName={projection.projectById.get(dialog.target.projectId)?.name ?? "Unknown project"}
        />
      )}
    </>
  );
}
