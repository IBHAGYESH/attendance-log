import { useEffect, useMemo, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import FullCalendar from "@fullcalendar/react";
import dayGridPlugin from "@fullcalendar/daygrid";
import listPlugin from "@fullcalendar/list";
import type { DayCellContentArg, DatesSetArg, EventClickArg, EventContentArg } from "@fullcalendar/core";
import {
  AlertTriangle,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  LayoutGrid,
  List,
} from "lucide-react";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingScreen } from "@/components/common/Spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getDaySummary } from "@/domain/ledger";
import { formatDuration, localDayKey, parseDayKey } from "@/domain/time";
import type { LedgerProjection } from "@/domain/types";
import { DayDetailDialog } from "@/features/calendar/DayDetailDialog";
import { useLedger } from "@/hooks/useLedger";
import { useNow } from "@/hooks/useNow";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/utils";

type CalendarView = "dayGridMonth" | "listMonth";

export default function CalendarPage() {
  usePageTitle("Calendar");
  const { projection, loading } = useLedger();
  const now = useNow();
  const calendarRef = useRef<FullCalendar>(null);
  const [searchParams] = useSearchParams();

  const [view, setView] = useState<CalendarView>("dayGridMonth");
  const [projectFilter, setProjectFilter] = useState<string>(
    () => searchParams.get("project") ?? "all"
  );
  const [title, setTitle] = useState(() =>
    new Date().toLocaleDateString([], { month: "long", year: "numeric" })
  );
  const [selectedDay, setSelectedDay] = useState<string | null>(
    () => searchParams.get("date") ?? null
  );

  const filterId = projectFilter === "all" ? null : projectFilter;
  const todayKey = localDayKey(now);

  useEffect(() => {
    const api = calendarRef.current?.getApi();
    if (!api) return;
    const isList = api.view.type === "listMonth";
    if (view === "listMonth" && !isList) api.changeView("listMonth");
    if (view === "dayGridMonth" && isList) api.changeView("dayGridMonth");
  }, [view]);

  useEffect(() => {
    const dateParam = searchParams.get("date");
    if (dateParam) {
      setSelectedDay(dateParam);
      try {
        calendarRef.current?.getApi().gotoDate(parseDayKey(dateParam));
      } catch {
        // ignore malformed dates
      }
    }
    const projectParam = searchParams.get("project");
    if (projectParam) setProjectFilter(projectParam);
  }, [searchParams]);

  const daySummaries = useMemo(() => {
    const map = new Map<string, ReturnType<typeof getDaySummary>>();
    for (const dayKey of projection.sessionsByDay.keys()) {
      map.set(dayKey, getDaySummary(projection, dayKey, now, filterId));
    }
    return map;
  }, [projection, now, filterId]);

  const calendarEvents = useMemo(() => {
    const events: Array<{
      id: string;
      title: string;
      start: string;
      allDay: boolean;
      backgroundColor: string;
      borderColor: string;
      textColor: string;
    }> = [];
    for (const [dayKey, sessions] of projection.sessionsByDay) {
      const filtered = filterId ? sessions.filter((s) => s.projectId === filterId) : sessions;
      if (filtered.length === 0) continue;
      events.push({
        id: dayKey,
        title: dayKey,
        start: dayKey,
        allDay: true,
        backgroundColor: "transparent",
        borderColor: "transparent",
        textColor: "inherit",
      });
    }
    return events;
  }, [projection.sessionsByDay, filterId]);

  if (loading) return <LoadingScreen />;

  const handleDatesSet = (arg: DatesSetArg) => {
    setTitle(arg.view.title);
  };

  const handleEventClick = (arg: EventClickArg) => {
    setSelectedDay(arg.event.id);
  };

  const renderDayCell = (arg: DayCellContentArg) => {
    const dayKey = localDayKey(arg.date);
    const summary = daySummaries.get(dayKey);
    const isToday = dayKey === todayKey;
    const sessions = summary?.sessions ?? [];
    const uniqueColors = [
      ...new Set(
        sessions.map((s) => projection.projectById.get(s.projectId)?.color ?? "#6366f1")
      ),
    ].slice(0, 4);

    return (
      <div
        role="button"
        tabIndex={0}
        onClick={(event) => {
          event.stopPropagation();
          setSelectedDay(dayKey);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setSelectedDay(dayKey);
          }
        }}
        className="flex h-full min-h-[70px] w-full cursor-pointer flex-col rounded-lg text-left outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-[92px]"
      >
        <div className="flex items-center justify-between gap-1">
          <span
            className={cn(
              "flex size-6 items-center justify-center rounded-full text-[0.7rem] font-semibold tabular-nums sm:size-7 sm:text-xs",
              isToday ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground/80"
            )}
          >
            {arg.date.getDate()}
          </span>
          {summary && summary.overtimeMs > 0 && (
            <span className="rounded-full bg-warning/15 px-1.5 py-0.5 text-[0.55rem] font-bold leading-none text-warning sm:text-[0.6rem]">
              OT
            </span>
          )}
        </div>

        {summary && sessions.length > 0 && (
          <div className="mt-auto space-y-1 pt-1.5">
            <div className="whitespace-nowrap font-display text-[0.72rem] font-bold leading-tight tabular-nums sm:text-sm">
              <span className="sm:hidden">
                {summary.workedMs >= 3_600_000
                  ? `${Math.floor(summary.workedMs / 3_600_000)}h`
                  : formatDuration(summary.workedMs, { compact: true })}
              </span>
              <span className="hidden sm:inline">
                {formatDuration(summary.workedMs, { compact: true })}
              </span>
            </div>
            <div className="hidden items-center gap-1 sm:flex">
              {uniqueColors.map((color, index) => (
                <span
                  key={`${color}-${index}`}
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
              ))}
              {summary.sessions.length > 1 && (
                <span className="text-[0.6rem] text-muted-foreground">
                  {summary.sessions.length}
                </span>
              )}
            </div>
            <div className="flex items-center gap-1 sm:hidden">
              {uniqueColors.slice(0, 2).map((color, index) => (
                <span
                  key={`${color}-${index}`}
                  className="size-1.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
              ))}
            </div>
            {summary.hasIncomplete && (
              <AlertTriangle className="size-3 text-warning" aria-label="Missing punch" />
            )}
          </div>
        )}
      </div>
    );
  };

  const renderListEvent = (arg: EventContentArg) => {
    const dayKey = arg.event.id;
    const summary = daySummaries.get(dayKey);
    if (!summary) return null;
    const colors = [
      ...new Set(summary.sessions.map((s) => projection.projectById.get(s.projectId)?.color ?? "#6366f1")),
    ];
    return (
      <div className="flex w-full flex-wrap items-center justify-between gap-2 py-3 pl-1 pr-3">
        <div className="flex items-center gap-2.5">
          <div className="flex -space-x-1">
            {colors.slice(0, 3).map((color, index) => (
              <span
                key={`${color}-${index}`}
                className="size-3 rounded-full ring-2 ring-card"
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <span className="font-display text-sm font-semibold tabular-nums">
            {formatDuration(summary.workedMs)}
          </span>
          <span className="text-xs text-muted-foreground">
            {summary.sessions.length} {summary.sessions.length === 1 ? "session" : "sessions"}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {summary.breakMs > 0 && (
            <Badge variant="muted">Break {formatDuration(summary.breakMs, { compact: true })}</Badge>
          )}
          {summary.overtimeMs > 0 && (
            <Badge variant="warning">OT {formatDuration(summary.overtimeMs, { compact: true })}</Badge>
          )}
          {summary.hasIncomplete && <Badge variant="destructive">Missing punch</Badge>}
        </div>
      </div>
    );
  };

  return (
    <>
      <PageHeader
        title="Calendar"
        description="A full-page view of your ledger. Each tile shows daily totals and overtime; click any day to inspect punches, breaks, corrections and the complete audit history."
      />

      <Card className="mb-4 p-3 sm:p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Select value={projectFilter} onValueChange={setProjectFilter}>
              <SelectTrigger className="w-[180px] sm:w-[220px]" aria-label="Filter by project">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All projects</SelectItem>
                {projection.projects.map((project) => (
                  <SelectItem key={project.id} value={project.id}>
                    <span className="flex items-center gap-2">
                      <span
                        className="size-2 rounded-full"
                        style={{ backgroundColor: project.color }}
                      />
                      {project.name}
                      {project.archived ? " (archived)" : ""}
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            <div className="inline-flex rounded-xl border border-border bg-muted/60 p-1">
              <button
                type="button"
                onClick={() => setView("dayGridMonth")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  view === "dayGridMonth"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <LayoutGrid className="size-3.5" />
                Month
              </button>
              <button
                type="button"
                onClick={() => setView("listMonth")}
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors",
                  view === "listMonth"
                    ? "bg-card text-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <List className="size-3.5" />
                List
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-1 sm:justify-end">
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Previous period"
              onClick={() => calendarRef.current?.getApi().prev()}
            >
              <ChevronLeft className="size-4" />
            </Button>
            <div className="min-w-[140px] text-center font-display text-sm font-semibold sm:min-w-[170px] sm:text-base">
              {title}
            </div>
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Next period"
              onClick={() => calendarRef.current?.getApi().next()}
            >
              <ChevronRight className="size-4" />
            </Button>
            <Button
              variant="outline"
              size="sm"
              className="ml-2"
              onClick={() => calendarRef.current?.getApi().today()}
            >
              Today
            </Button>
          </div>
        </div>
      </Card>

      <div className="attendance-calendar">
        <FullCalendar
          ref={calendarRef}
          plugins={[dayGridPlugin, listPlugin]}
          initialView="dayGridMonth"
          initialDate={searchParams.get("date") ?? undefined}
          headerToolbar={false}
          footerToolbar={false}
          firstDay={1}
          height="auto"
          fixedWeekCount={false}
          showNonCurrentDates
          dayCellContent={renderDayCell}
          events={calendarEvents}
          eventClick={handleEventClick}
          eventContent={renderListEvent}
          datesSet={handleDatesSet}
          dayHeaderFormat={{ weekday: "short" }}
          listDayFormat={{ weekday: "long", month: "short", day: "numeric" }}
          listDaySideFormat={false}
          noEventsContent="No tracked time this month"
          eventDisplay="block"
          displayEventTime={false}
        />
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[0.7rem] text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <CalendarDays className="size-3.5" />
          Click a day tile to open its details
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="rounded-full bg-warning/15 px-1.5 py-0.5 text-[0.6rem] font-bold text-warning">
            OT
          </span>
          Overtime recorded
        </span>
        <span className="inline-flex items-center gap-1.5">
          <AlertTriangle className="size-3.5 text-warning" />
          Incomplete punch
        </span>
      </div>

      <DayDetailDialog
        open={selectedDay !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedDay(null);
        }}
        dayKey={selectedDay ?? todayKey}
        projectFilter={filterId}
      />
    </>
  );
}
