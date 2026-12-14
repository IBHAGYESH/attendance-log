import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Archive,
  ArchiveRestore,
  Clock3,
  Download,
  FolderKanban,
  Pencil,
  Play,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { ConfirmDialog } from "@/components/common/ConfirmDialog";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingScreen } from "@/components/common/Spinner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { setProjectArchived } from "@/db/ledgerRepository";
import { getProjectTotals, getSessionMetrics } from "@/domain/ledger";
import { formatClock, formatDuration } from "@/domain/time";
import { exportBackup } from "@/features/backup/backup";
import { ProjectFormDialog } from "@/features/projects/ProjectFormDialog";
import { describeSchedule, describeShift } from "@/features/projects/projectUtils";
import { useLedger } from "@/hooks/useLedger";
import { useNow } from "@/hooks/useNow";
import { usePageTitle } from "@/hooks/usePageTitle";
import type { Project } from "@/domain/types";
import { getErrorMessage } from "@/lib/utils";

export default function ProjectsPage() {
  usePageTitle("Projects");
  const { projection, loading } = useLedger();
  const now = useNow();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Project | null>(null);
  const [archiveTarget, setArchiveTarget] = useState<Project | null>(null);
  const [busyExport, setBusyExport] = useState<string | null>(null);

  const activeProjects = projection.projects.filter((p) => !p.archived);
  const archivedProjects = projection.projects.filter((p) => p.archived);

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (project: Project) => {
    setEditing(project);
    setFormOpen(true);
  };

  const handleArchive = async () => {
    if (!archiveTarget) return;
    const target = archiveTarget;
    try {
      await setProjectArchived(target.id, true);
      toast.success(`${target.name} archived`, {
        action: {
          label: "Undo",
          onClick: () => {
            void setProjectArchived(target.id, false).then(() => toast.success("Project restored"));
          },
        },
      });
      setArchiveTarget(null);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleRestore = async (project: Project) => {
    try {
      await setProjectArchived(project.id, false);
      toast.success(`${project.name} restored`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const handleExport = async (project: Project) => {
    setBusyExport(project.id);
    try {
      const { filename } = await exportBackup({ scope: "project", projectId: project.id });
      toast.success("Project exported", { description: filename });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyExport(null);
    }
  };

  if (loading) return <LoadingScreen />;

  return (
    <>
      <PageHeader
        title="Projects"
        description="Every project has its own shift length, break allowance and independent timer. All changes are kept in an append-only ledger."
        actions={
          <Button onClick={openCreate}>
            <Plus className="size-4" />
            New project
          </Button>
        }
      />

      {projection.projects.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="Create your first project"
          description="Set your shift duration and start tracking. You can add as many projects as you like and track them at the same time."
          action={
            <Button onClick={openCreate}>
              <Plus className="size-4" />
              Create project
            </Button>
          }
        />
      ) : (
        <div className="space-y-10">
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {activeProjects.map((project) => (
              <ProjectCard
                key={project.id}
                project={project}
                projection={projection}
                now={now}
                onEdit={openEdit}
                onArchive={setArchiveTarget}
                onExport={handleExport}
                exporting={busyExport === project.id}
              />
            ))}
          </div>

          {archivedProjects.length > 0 && (
            <section>
              <div className="mb-3 flex items-center gap-2">
                <Archive className="size-4 text-muted-foreground" />
                <h2 className="font-display text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  Archived ({archivedProjects.length})
                </h2>
              </div>
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {archivedProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    projection={projection}
                    now={now}
                    onEdit={openEdit}
                    onRestore={handleRestore}
                    onExport={handleExport}
                    exporting={busyExport === project.id}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={editing} />

      <ConfirmDialog
        open={Boolean(archiveTarget)}
        onOpenChange={(open) => !open && setArchiveTarget(null)}
        title={`Archive ${archiveTarget?.name ?? "project"}?`}
        description="The project will be hidden from tracking, but all of its history stays available in the calendar and exports. You can restore it at any time."
        confirmLabel="Archive project"
        onConfirm={handleArchive}
      />
    </>
  );
}

function ProjectCard({
  project,
  projection,
  now,
  onEdit,
  onArchive,
  onRestore,
  onExport,
  exporting,
}: {
  project: Project;
  projection: ReturnType<typeof useLedger>["projection"];
  now: number;
  onEdit: (project: Project) => void;
  onArchive?: (project: Project) => void;
  onRestore?: (project: Project) => void;
  onExport: (project: Project) => void;
  exporting: boolean;
}) {
  const totals = getProjectTotals(projection, project.id, now);
  const active = projection.activeByProject.get(project.id);
  const activeMetrics = active ? getSessionMetrics(active, project.shiftMinutes, now) : null;

  return (
    <Card className="group relative overflow-hidden">
      <div
        className="absolute inset-x-0 top-0 h-1 opacity-90"
        style={{ background: `linear-gradient(90deg, ${project.color}, transparent)` }}
      />
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="flex size-11 shrink-0 items-center justify-center rounded-xl text-base font-bold text-white shadow-md"
              style={{ backgroundColor: project.color, boxShadow: `0 8px 20px ${project.color}40` }}
            >
              {project.name.slice(0, 1).toUpperCase()}
            </div>
            <div className="min-w-0">
              <h3 className="truncate font-display text-base font-semibold tracking-tight">
                {project.name}
              </h3>
              <p className="truncate text-xs text-muted-foreground">{describeSchedule(project)}</p>
            </div>
          </div>
          {active ? (
            <Badge variant="live">
              <span className="size-1.5 rounded-full bg-success live-dot" />
              {activeMetrics?.onBreak ? "On break" : "Tracking"}
            </Badge>
          ) : (
            <Badge variant="muted">Idle</Badge>
          )}
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2 rounded-xl bg-muted/50 p-3">
          <div>
            <div className="flex items-center gap-1 text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
              <Clock3 className="size-3" /> Shift
            </div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums">
              {describeShift(project.shiftMinutes)}
            </div>
          </div>
          <div>
            <div className="text-[0.68rem] font-semibold uppercase tracking-wider text-muted-foreground">
              Break allowance
            </div>
            <div className="mt-0.5 text-sm font-semibold tabular-nums">
              {project.breakMinutes} min
            </div>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-xl border border-border/70 px-2 py-2.5">
            <div className="font-display text-sm font-bold tabular-nums">
              {formatDuration(totals.workedMs)}
            </div>
            <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">Tracked</div>
          </div>
          <div className="rounded-xl border border-border/70 px-2 py-2.5">
            <div className="font-display text-sm font-bold tabular-nums text-warning">
              {formatDuration(totals.overtimeMs)}
            </div>
            <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">Overtime</div>
          </div>
          <div className="rounded-xl border border-border/70 px-2 py-2.5">
            <div className="font-display text-sm font-bold tabular-nums">{totals.sessionCount}</div>
            <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">Sessions</div>
          </div>
        </div>

        {active && activeMetrics && (
          <div className="mt-4 flex items-center justify-between rounded-xl border border-success/25 bg-success/8 px-3 py-2">
            <span className="text-xs font-medium text-success">Live timer</span>
            <span className="font-display text-base font-bold tabular-nums text-success">
              {formatClock(activeMetrics.workedMs)}
            </span>
          </div>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-2">
          {!project.archived && (
            <Button asChild size="sm" variant={active ? "outline" : "default"} className="flex-1">
              <Link to="/track">
                <Play className="size-3.5" />
                {active ? "Open tracker" : "Track time"}
              </Link>
            </Button>
          )}
          {project.archived && onRestore && (
            <Button
              size="sm"
              variant="outline"
              className="flex-1"
              onClick={() => onRestore(project)}
            >
              <ArchiveRestore className="size-3.5" />
              Restore
            </Button>
          )}
          <Button
            size="icon-sm"
            variant="outline"
            title="Edit project"
            aria-label={`Edit ${project.name}`}
            onClick={() => onEdit(project)}
          >
            <Pencil className="size-3.5" />
          </Button>
          <Button
            size="icon-sm"
            variant="outline"
            title="Export project data"
            aria-label={`Export ${project.name}`}
            disabled={exporting}
            onClick={() => onExport(project)}
          >
            <Download className="size-3.5" />
          </Button>
          {!project.archived && onArchive && (
            <Button
              size="icon-sm"
              variant="ghost"
              title="Archive project"
              aria-label={`Archive ${project.name}`}
              onClick={() => onArchive(project)}
              className="text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3.5" />
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
