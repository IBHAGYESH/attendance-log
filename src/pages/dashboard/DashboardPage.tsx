import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { formatDistanceToNow } from "date-fns";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowUpRight,
  Briefcase,
  Clock3,
  Coffee,
  Flame,
  FolderKanban,
  Plus,
  Timer,
  TrendingUp,
} from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingScreen } from "@/components/common/Spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { getEventLabel, getSessionMetrics } from "@/domain/ledger";
import {
  formatClock,
  formatDateTime,
  formatDuration,
  localDayKey,
} from "@/domain/time";
import type { LedgerProjection, Project } from "@/domain/types";
import { ProjectFormDialog } from "@/features/projects/ProjectFormDialog";
import {
  buildDailySeries,
  computeProjectShares,
  computeRangeTotals,
  getSessionDuration,
  lastNDayKeys,
  startOfMonthMs,
  startOfTodayMs,
  startOfWeekMs,
} from "@/features/dashboard/stats";
import { useLedger } from "@/hooks/useLedger";
import { useNow } from "@/hooks/useNow";
import { usePageTitle } from "@/hooks/usePageTitle";
import { cn } from "@/lib/utils";

interface TooltipPayloadItem {
  name?: string;
  value?: number | string;
  color?: string;
  dataKey?: string | number;
  payload?: Record<string, unknown>;
}

function ChartTooltip({
  active,
  payload,
  label,
  projects,
  mode = "hours",
}: {
  active?: boolean;
  payload?: readonly TooltipPayloadItem[];
  label?: string | number;
  projects?: Project[];
  mode?: "hours" | "duration";
}) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className="rounded-xl border border-border bg-popover/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
      <div className="mb-1.5 font-display text-xs font-semibold">{label}</div>
      <div className="space-y-1">
        {payload
          .filter((item) => Number(item.value) > 0)
          .map((item) => {
            const project = projects?.find((p) => p.id === String(item.dataKey));
            const name = project?.name ?? String(item.name ?? item.dataKey ?? "");
            const value = Number(item.value);
            return (
              <div key={`${item.dataKey}`} className="flex items-center justify-between gap-4">
                <span className="flex items-center gap-1.5 text-muted-foreground">
                  <span
                    className="size-2 rounded-full"
                    style={{ backgroundColor: item.color ?? project?.color ?? "#6366f1" }}
                  />
                  {name}
                </span>
                <span className="font-semibold tabular-nums">
                  {mode === "duration"
                    ? formatDuration(value * 3_600_000)
                    : `${value.toFixed(2)}h`}
                </span>
              </div>
            );
          })}
      </div>
    </div>
  );
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="flex h-[250px] items-center justify-center rounded-xl border border-dashed border-border text-xs text-muted-foreground">
      {label}
    </div>
  );
}

export default function DashboardPage() {
  usePageTitle("Dashboard");
  const { projection, loading } = useLedger();
  const now = useNow();
  const [formOpen, setFormOpen] = useState(false);

  const projects = projection.projects;
  const activeProjects = projects.filter((p) => !p.archived);
  const activeSessions = [...projection.activeByProject.values()].filter((session) => {
    const project = projection.projectById.get(session.projectId);
    return project && !project.archived;
  });

  const stats = useMemo(() => {
    const todayStart = startOfTodayMs(now);
    const today = computeRangeTotals(projection, todayStart, now, now);
    const week = computeRangeTotals(projection, startOfWeekMs(now), now, now);
    const month = computeRangeTotals(projection, startOfMonthMs(now), now, now);
    const dayKeys = lastNDayKeys(14, now);
    const series = buildDailySeries(projection, dayKeys, activeProjects, now);
    const shares = computeProjectShares(projection, startOfMonthMs(now), now, now);
    return { today, week, month, series, shares };
  }, [projection, now, activeProjects]);

  const recentEvents = useMemo(
    () =>
      [...projection.events]
        .filter((e) => e.type !== "PROJECT_UPDATED")
        .sort((a, b) => b.recordedAt.localeCompare(a.recordedAt))
        .slice(0, 7),
    [projection.events]
  );

  if (loading) return <LoadingScreen />;

  if (projects.length === 0) {
    return (
      <>
        <PageHeader
          title="Dashboard"
          description="Your day at a glance — tracked time, overtime, project breakdown and ledger activity."
        />
        <EmptyState
          icon={FolderKanban}
          title="Welcome to Attendance Log"
          description="Create your first project to unlock the dashboard. Set your shift length and start tracking as many projects as you need at the same time."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="size-4" />
              Create your first project
            </Button>
          }
        />
        <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={null} />
      </>
    );
  }

  const todayKey = localDayKey(now);
  const todaySummary = projection.sessionsByDay.get(todayKey) ?? [];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="Your day at a glance — tracked time, overtime, project breakdown and ledger activity."
        actions={
          <>
            <Button variant="outline" asChild>
              <Link to="/calendar">
                <Clock3 className="size-4" />
                Calendar
              </Link>
            </Button>
            <Button asChild>
              <Link to="/track">
                <Timer className="size-4" />
                Track time
              </Link>
            </Button>
          </>
        }
      />

      <div className="space-y-4 sm:space-y-6">
        {activeSessions.length > 0 && (
          <section>
            <div className="mb-3 flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                <span className="size-1.5 rounded-full bg-success live-dot" />
                Live now
              </h2>
              <Link
                to="/track"
                className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
              >
                Open tracker <ArrowUpRight className="size-3.5" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {activeSessions.map((session) => {
                const project = projection.projectById.get(session.projectId)!;
                const metrics = getSessionMetrics(session, project.shiftMinutes, now);
                return (
                  <Link
                    key={session.id}
                    to="/track"
                    className="group relative overflow-hidden rounded-2xl border border-border bg-card p-4 card-shadow transition-all hover:-translate-y-0.5 hover:border-primary/30"
                  >
                    <div
                      className="absolute inset-y-0 left-0 w-1"
                      style={{ backgroundColor: project.color }}
                    />
                    <div className="flex items-start justify-between gap-2 pl-1.5">
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold">{project.name}</div>
                        <div className="mt-0.5 text-[0.7rem] text-muted-foreground">
                          Started {new Date(session.start).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                      {metrics.onBreak ? (
                        <Badge variant="warning">Break</Badge>
                      ) : metrics.overtimeOn ? (
                        <Badge variant="destructive">Overtime</Badge>
                      ) : (
                        <Badge variant="live">Working</Badge>
                      )}
                    </div>
                    <div className="mt-3 flex items-end justify-between gap-2 pl-1.5">
                      <div
                        className={cn(
                          "font-display text-2xl font-bold tabular-nums",
                          metrics.overtimeOn && !metrics.onBreak && "text-warning"
                        )}
                      >
                        {formatClock(metrics.workedMs)}
                      </div>
                      <div className="text-right text-[0.7rem] text-muted-foreground">
                        {metrics.overtimeOn ? (
                          <span className="font-semibold text-warning">
                            +{formatDuration(metrics.overtimeMs)} OT
                          </span>
                        ) : (
                          <span>{formatDuration(metrics.remainingMs)} left</span>
                        )}
                        <div>
                          {metrics.overtimeOn
                            ? "shift complete"
                            : `ends ~${new Date(metrics.projectedEnd ?? now).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`}
                        </div>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </section>
        )}

        {/* KPI tiles */}
        <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
          <StatTile
            label="Today"
            value={formatDuration(stats.today.workedMs)}
            sub={`${stats.today.sessionCount} session${stats.today.sessionCount === 1 ? "" : "s"} · ${formatDuration(stats.today.breakMs)} break`}
            icon={<Clock3 className="size-4" />}
            accent="indigo"
          />
          <StatTile
            label="This week"
            value={formatDuration(stats.week.workedMs)}
            sub={`${formatDuration(stats.week.overtimeMs)} overtime`}
            icon={<TrendingUp className="size-4" />}
            accent="teal"
          />
          <StatTile
            label="Overtime this week"
            value={formatDuration(stats.week.overtimeMs)}
            sub={`${formatDuration(stats.week.breakMs)} on breaks`}
            icon={<Flame className="size-4" />}
            accent="amber"
          />
          <StatTile
            label="Projects"
            value={String(activeProjects.length)}
            sub={
              activeSessions.length > 0
                ? `${activeSessions.length} tracking right now`
                : `${projects.length - activeProjects.length} archived`
            }
            icon={<Briefcase className="size-4" />}
            accent="violet"
          />
        </div>

        {/* Daily hours + project share */}
        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Daily hours</CardTitle>
                <CardDescription>Tracked time across all projects over the last 14 days</CardDescription>
              </div>
              <Badge variant="secondary">14 days</Badge>
            </CardHeader>
            <CardContent>
              {stats.series.some((point) => point.totalHours > 0) ? (
                <>
                  <div className="h-[250px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={stats.series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} barCategoryGap="28%">
                        <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                        <XAxis
                          dataKey="label"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                          interval="preserveStartEnd"
                          minTickGap={18}
                        />
                        <YAxis
                          tickLine={false}
                          axisLine={false}
                          tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                          tickFormatter={(value: number) => `${value}h`}
                        />
                        <Tooltip
                          cursor={{ fill: "var(--muted)", opacity: 0.5 }}
                          content={(props) => (
                            <ChartTooltip
                              {...(props as { active?: boolean; payload?: readonly TooltipPayloadItem[]; label?: string })}
                              projects={activeProjects}
                            />
                          )}
                        />
                        {activeProjects.map((project, index) => (
                          <Bar
                            key={project.id}
                            dataKey={(row: Record<string, unknown>) =>
                              (row.byProject as Record<string, number>)?.[project.id] ?? 0
                            }
                            name={project.name}
                            stackId="projects"
                            fill={project.color}
                            radius={index === activeProjects.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                            maxBarSize={34}
                          />
                        ))}
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5">
                    {activeProjects.map((project) => (
                      <span key={project.id} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
                        <span className="size-2 rounded-full" style={{ backgroundColor: project.color }} />
                        {project.name}
                      </span>
                    ))}
                  </div>
                </>
              ) : (
                <EmptyChart label="No tracked time yet in the last 14 days. Start a shift to see your chart." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Project split</CardTitle>
              <CardDescription>Share of tracked time this month</CardDescription>
            </CardHeader>
            <CardContent>
              {stats.shares.length > 0 ? (
                <>
                  <div className="relative h-[190px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        <Pie
                          data={stats.shares}
                          dataKey="workedMs"
                          nameKey="project.name"
                          innerRadius={58}
                          outerRadius={82}
                          paddingAngle={3}
                          stroke="var(--card)"
                          strokeWidth={3}
                        >
                          {stats.shares.map((share) => (
                            <Cell key={share.project.id} fill={share.project.color} />
                          ))}
                        </Pie>
                        <Tooltip
                          content={(props) => {
                            const payload = props.payload as unknown as readonly TooltipPayloadItem[] | undefined;
                            const first = payload?.[0]?.payload as { project?: Project; workedMs?: number } | undefined;
                            if (!props.active || !first?.project) return null;
                            return (
                              <div className="rounded-xl border border-border bg-popover/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
                                <div className="font-semibold">{first.project.name}</div>
                                <div className="tabular-nums text-muted-foreground">
                                  {formatDuration(first.workedMs ?? 0)}
                                </div>
                              </div>
                            );
                          }}
                        />
                      </PieChart>
                    </ResponsiveContainer>
                    <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                      <div className="font-display text-lg font-bold tabular-nums">
                        {formatDuration(stats.month.workedMs, { compact: true })}
                      </div>
                      <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                        This month
                      </div>
                    </div>
                  </div>
                  <div className="mt-2 space-y-2">
                    {stats.shares.slice(0, 5).map((share) => {
                      const total = stats.shares.reduce((sum, s) => sum + s.workedMs, 0);
                      const pct = total > 0 ? Math.round((share.workedMs / total) * 100) : 0;
                      return (
                        <div key={share.project.id} className="flex items-center justify-between gap-3 text-xs">
                          <span className="flex min-w-0 items-center gap-2">
                            <span
                              className="size-2.5 shrink-0 rounded-full"
                              style={{ backgroundColor: share.project.color }}
                            />
                            <span className="truncate">{share.project.name}</span>
                          </span>
                          <span className="shrink-0 tabular-nums text-muted-foreground">
                            {formatDuration(share.workedMs, { compact: true })} · {pct}%
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </>
              ) : (
                <EmptyChart label="No time tracked this month yet." />
              )}
            </CardContent>
          </Card>
        </div>

        {/* Overtime trend + recent activity */}
        <div className="grid gap-4 xl:grid-cols-3">
          <Card className="xl:col-span-2">
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Overtime trend</CardTitle>
                <CardDescription>Overtime hours per day over the last 14 days</CardDescription>
              </div>
              <Badge variant={stats.week.overtimeMs > 0 ? "warning" : "success"}>
                {formatDuration(stats.week.overtimeMs)} this week
              </Badge>
            </CardHeader>
            <CardContent>
              {stats.series.some((point) => point.totalHours > 0) ? (
                <div className="h-[210px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.series} margin={{ top: 8, right: 4, left: -18, bottom: 0 }}>
                      <defs>
                        <linearGradient id="overtimeFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#f59e0b" stopOpacity={0.35} />
                          <stop offset="95%" stopColor="#f59e0b" stopOpacity={0} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                      <XAxis
                        dataKey="label"
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                        interval="preserveStartEnd"
                        minTickGap={18}
                      />
                      <YAxis
                        tickLine={false}
                        axisLine={false}
                        tick={{ fontSize: 11, fill: "var(--muted-foreground)" }}
                        tickFormatter={(value: number) => `${value}h`}
                      />
                      <Tooltip
                        content={(props) => (
                          <ChartTooltip
                            {...(props as { active?: boolean; payload?: readonly TooltipPayloadItem[]; label?: string })}
                          />
                        )}
                      />
                      <Area
                        type="monotone"
                        dataKey="overtimeHours"
                        name="Overtime"
                        stroke="#f59e0b"
                        strokeWidth={2.5}
                        fill="url(#overtimeFill)"
                        dot={{ r: 2.5, fill: "#f59e0b", strokeWidth: 0 }}
                        activeDot={{ r: 4 }}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <EmptyChart label="No tracked time yet. Overtime trends will appear here." />
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex-row items-start justify-between gap-4">
              <div>
                <CardTitle>Recent ledger activity</CardTitle>
                <CardDescription>Latest append-only events</CardDescription>
              </div>
              <Activity className="size-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              {recentEvents.length === 0 ? (
                <p className="text-xs text-muted-foreground">No activity yet.</p>
              ) : (
                <ol className="space-y-3">
                  {recentEvents.map((event) => {
                    const project = projection.projectById.get(event.projectId);
                    const isAudit = event.type === "PUNCH_CORRECTED" || event.type === "PUNCH_VOIDED";
                    return (
                      <li key={event.id} className="flex gap-3">
                        <span
                          className={cn(
                            "mt-1.5 size-2 shrink-0 rounded-full",
                            isAudit ? "bg-primary" : "bg-muted-foreground/40"
                          )}
                          style={!isAudit && project ? { backgroundColor: project.color } : undefined}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-baseline justify-between gap-2">
                            <span className="truncate text-xs font-semibold">
                              {getEventLabel(event.type)}
                              {project ? <span className="font-normal text-muted-foreground"> · {project.name}</span> : null}
                            </span>
                            <span className="shrink-0 text-[0.65rem] text-muted-foreground">
                              {formatDistanceToNow(new Date(event.recordedAt), { addSuffix: true })}
                            </span>
                          </div>
                          <div className="mt-0.5 text-[0.7rem] text-muted-foreground">
                            {isAudit ? "Audit event" : formatDateTime(event.occurredAt)}
                            {event.comment ? ` — “${event.comment}”` : ""}
                          </div>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={null} />
    </>
  );
}

function StatTile({
  label,
  value,
  sub,
  icon,
  accent,
}: {
  label: string;
  value: string;
  sub: string;
  icon: React.ReactNode;
  accent: "indigo" | "teal" | "amber" | "violet";
}) {
  const accentClasses: Record<typeof accent, string> = {
    indigo: "bg-indigo-500/10 text-indigo-500",
    teal: "bg-teal-500/10 text-teal-600 dark:text-teal-400",
    amber: "bg-amber-500/10 text-amber-600 dark:text-amber-400",
    violet: "bg-violet-500/10 text-violet-500",
  };
  return (
    <Card className="p-4 sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
            {label}
          </div>
          <div className="mt-1.5 truncate font-display text-xl font-bold tracking-tight tabular-nums sm:text-2xl">
            {value}
          </div>
          <div className="mt-1 truncate text-[0.7rem] text-muted-foreground">{sub}</div>
        </div>
        <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", accentClasses[accent])}>
          {icon}
        </span>
      </div>
    </Card>
  );
}
