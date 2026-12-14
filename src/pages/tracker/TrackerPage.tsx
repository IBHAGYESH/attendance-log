import { useState } from "react";
import { FolderKanban, Plus, Timer } from "lucide-react";
import { EmptyState } from "@/components/common/EmptyState";
import { PageHeader } from "@/components/common/PageHeader";
import { LoadingScreen } from "@/components/common/Spinner";
import { Button } from "@/components/ui/button";
import { ProjectFormDialog } from "@/features/projects/ProjectFormDialog";
import { TrackerCard } from "@/features/tracker/TrackerCard";
import { useLedger } from "@/hooks/useLedger";
import { useNow } from "@/hooks/useNow";
import { usePageTitle } from "@/hooks/usePageTitle";

export default function TrackerPage() {
  usePageTitle("Track time");
  const { projection, loading } = useLedger();
  const now = useNow();
  const [formOpen, setFormOpen] = useState(false);

  const projects = projection.projects.filter((project) => !project.archived);
  const sorted = [...projects].sort((a, b) => {
    const aActive = projection.activeByProject.has(a.id) ? 0 : 1;
    const bActive = projection.activeByProject.has(b.id) ? 0 : 1;
    if (aActive !== bActive) return aActive - bActive;
    return a.createdAt.localeCompare(b.createdAt);
  });
  const activeCount = sorted.filter((p) => projection.activeByProject.has(p.id)).length;

  if (loading) return <LoadingScreen />;

  return (
    <>
      <PageHeader
        title="Track time"
        description={
          activeCount > 0
            ? `${activeCount} project${activeCount > 1 ? "s" : ""} running right now. Each timer tracks its own shift and overtime independently.`
            : "Start any project whenever you begin working. You can run several projects at the same time — each one tracks its own breaks and overtime."
        }
        actions={
          <Button onClick={() => setFormOpen(true)}>
            <Plus className="size-4" />
            New project
          </Button>
        }
      />

      {sorted.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No projects yet"
          description="Create a project with its shift length, then start tracking your time. You can add more projects later and track them simultaneously."
          action={
            <Button onClick={() => setFormOpen(true)}>
              <Plus className="size-4" />
              Create project
            </Button>
          }
        />
      ) : (
        <>
          {activeCount === 0 && (
            <div className="mb-5 flex items-center gap-2 rounded-2xl border border-border/70 bg-card/60 px-4 py-3 text-xs text-muted-foreground">
              <Timer className="size-4 shrink-0 text-primary" />
              Overtime only starts after a project's configured shift duration has been completed.
            </div>
          )}
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {sorted.map((project) => (
              <TrackerCard key={project.id} project={project} projection={projection} now={now} />
            ))}
          </div>
        </>
      )}

      <ProjectFormDialog open={formOpen} onOpenChange={setFormOpen} project={null} />
    </>
  );
}
