import { useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Database,
  Download,
  FileJson,
  HardDriveDownload,
  Upload,
} from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDateTime } from "@/domain/time";
import {
  countDuplicateEvents,
  exportBackup,
  importBackup,
  parseBackupText,
  type BackupSummary,
} from "@/features/backup/backup";
import type { BackupPayload } from "@/domain/types";
import { useLedger } from "@/hooks/useLedger";
import { getErrorMessage } from "@/lib/utils";

export function BackupSettings() {
  const { projection } = useLedger();
  const [scope, setScope] = useState<"all" | "project">("all");
  const [projectId, setProjectId] = useState("");
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [preview, setPreview] = useState<{
    payload: BackupPayload;
    summary: BackupSummary;
    duplicates: number;
  } | null>(null);
  const [importMode, setImportMode] = useState<"merge" | "replace">("merge");
  const [applySettings, setApplySettings] = useState(true);
  const [importing, setImporting] = useState(false);

  const projects = useMemo(
    () => [...projection.projects].sort((a, b) => a.name.localeCompare(b.name)),
    [projection.projects]
  );

  const selectedProject = projectId || projects[0]?.id || "";

  const handleExport = async () => {
    if (scope === "project" && !selectedProject) {
      toast.error("Select a project to export");
      return;
    }
    setExporting(true);
    try {
      const { filename } = await exportBackup({
        scope,
        projectId: scope === "project" ? selectedProject : undefined,
      });
      toast.success("Export downloaded", { description: filename });
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setExporting(false);
    }
  };

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = parseBackupText(text);
      const duplicates = await countDuplicateEvents(parsed.payload.events);
      setPreview({ ...parsed, duplicates });
      setImportMode("merge");
      setApplySettings(Boolean(parsed.summary.hasSettings));
    } catch (error) {
      toast.error("Could not import file", { description: getErrorMessage(error) });
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleImport = async () => {
    if (!preview) return;
    setImporting(true);
    try {
      const result = await importBackup({
        payload: preview.payload,
        mode: importMode,
        applySettings: applySettings && preview.summary.hasSettings,
      });
      toast.success(
        importMode === "replace"
          ? `Replaced ledger with ${result.imported} events`
          : `Imported ${result.imported} new events`,
        {
          description:
            result.skipped > 0
              ? `${result.skipped} duplicate events were skipped.`
              : "The ledger stays append-only and fully traceable.",
        }
      );
      setPreview(null);
    } catch (error) {
      toast.error("Import failed", { description: getErrorMessage(error) });
    } finally {
      setImporting(false);
    }
  };

  return (
    <>
      <Card id="data">
        <CardHeader>
          <div className="flex items-start gap-3">
            <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Database className="size-5" />
            </span>
            <div>
              <CardTitle>Data & backup</CardTitle>
              <CardDescription>
                Everything is stored locally on this device in IndexedDB. Export a JSON backup and
                import it on another device — no backend or account required.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Export */}
          <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Download className="size-4 text-primary" />
              <h3 className="text-sm font-semibold">Export data</h3>
            </div>
            <RadioGroup
              value={scope}
              onValueChange={(value) => setScope(value as "all" | "project")}
              className="grid gap-2 sm:grid-cols-2"
            >
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                <RadioGroupItem value="all" id="export-all" className="mt-0.5" />
                <span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <HardDriveDownload className="size-3.5" />
                    Entire app data
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    All projects, the complete ledger, and app preferences.
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                <RadioGroupItem value="project" id="export-project" className="mt-0.5" />
                <span>
                  <span className="flex items-center gap-1.5 text-sm font-semibold">
                    <FileJson className="size-3.5" />
                    A specific project
                  </span>
                  <span className="mt-0.5 block text-xs text-muted-foreground">
                    Only that project's config and full audit ledger.
                  </span>
                </span>
              </label>
            </RadioGroup>
            {scope === "project" && (
              <div className="mt-3">
                <Select value={selectedProject} onValueChange={setProjectId}>
                  <SelectTrigger className="w-full sm:w-72">
                    <SelectValue placeholder="Select a project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        <span className="flex items-center gap-2">
                          <span
                            className="size-2 rounded-full"
                            style={{ backgroundColor: project.color }}
                          />
                          {project.name}
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            )}
            <Button className="mt-4" onClick={handleExport} disabled={exporting || projects.length === 0}>
              <Download className="size-4" />
              {exporting ? "Preparing export…" : "Export JSON"}
            </Button>
          </div>

          {/* Import */}
          <div className="rounded-2xl border border-border bg-muted/30 p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2">
              <Upload className="size-4 text-primary" />
              <h3 className="text-sm font-semibold">Import data</h3>
            </div>
            <p className="mb-3 text-xs leading-relaxed text-muted-foreground">
              Load a previously exported JSON file from this or another device. Files are validated
              before anything changes. Merge mode appends new events and skips duplicates by event
              ID, keeping the ledger intact.
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleFile(e.target.files?.[0])}
            />
            <Button variant="outline" onClick={() => fileInputRef.current?.click()}>
              <Upload className="size-4" />
              Choose JSON backup…
            </Button>
          </div>

          <div className="flex items-start gap-2 text-xs text-muted-foreground">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" />
            <p>
              Current ledger: <strong className="text-foreground">{projection.events.length}</strong>{" "}
              events across{" "}
              <strong className="text-foreground">{projection.projects.length}</strong> projects and{" "}
              <strong className="text-foreground">{projection.sessions.length}</strong> sessions.
            </p>
          </div>
        </CardContent>
      </Card>

      <Dialog open={preview !== null} onOpenChange={(open) => !open && setPreview(null)}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Import backup</DialogTitle>
            <DialogDescription>
              Review what's in this file before importing. Nothing changes until you confirm.
            </DialogDescription>
          </DialogHeader>
          {preview && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <div className="font-display text-xl font-bold">{preview.summary.projects.length}</div>
                  <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                    Projects
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <div className="font-display text-xl font-bold">{preview.summary.sessionCount}</div>
                  <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                    Sessions
                  </div>
                </div>
                <div className="rounded-xl border border-border bg-muted/40 p-3">
                  <div className="font-display text-xl font-bold">{preview.summary.eventCount}</div>
                  <div className="text-[0.65rem] uppercase tracking-wider text-muted-foreground">
                    Events
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-muted-foreground">Exported</span>
                  <span className="font-medium">{formatDateTime(preview.summary.exportedAt)}</span>
                  <Badge variant="outline">schema v{preview.payload.schemaVersion}</Badge>
                  {preview.summary.scope === "project" && <Badge variant="secondary">Project export</Badge>}
                </div>
                <div className="mt-2 space-y-1 border-t border-border pt-2">
                  {preview.summary.projects.map((project) => (
                    <div key={project.id} className="flex items-center justify-between gap-3">
                      <span className="truncate font-medium">{project.name}</span>
                      <span className="shrink-0 text-muted-foreground">
                        {project.eventCount} events
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <Label>Import mode</Label>
                <RadioGroup
                  value={importMode}
                  onValueChange={(value) => setImportMode(value as "merge" | "replace")}
                  className="space-y-2"
                >
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                    <RadioGroupItem value="merge" id="mode-merge" className="mt-0.5" />
                    <span>
                      <span className="text-sm font-semibold">Merge (recommended)</span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Append new events and skip {preview.duplicates} duplicate event(s) already on
                        this device.
                      </span>
                    </span>
                  </label>
                  <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-border bg-card p-3 transition-colors has-[[data-state=checked]]:border-primary has-[[data-state=checked]]:bg-primary/5">
                    <RadioGroupItem value="replace" id="mode-replace" className="mt-0.5" />
                    <span>
                      <span className="flex items-center gap-1.5 text-sm font-semibold text-destructive">
                        <AlertTriangle className="size-3.5" />
                        Replace this device's ledger
                      </span>
                      <span className="mt-0.5 block text-xs text-muted-foreground">
                        Remove all current events on this device and replace them with this backup.
                      </span>
                    </span>
                  </label>
                </RadioGroup>
              </div>

              {preview.summary.hasSettings && (
                <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-border bg-muted/30 p-3 text-xs">
                  <input
                    type="checkbox"
                    checked={applySettings}
                    onChange={(e) => setApplySettings(e.target.checked)}
                    className="mt-0.5 size-4 accent-[var(--primary)]"
                  />
                  <span>
                    <span className="font-semibold">Also apply app preferences</span>
                    <span className="mt-0.5 block text-muted-foreground">
                      Theme and notification settings stored in this backup.
                    </span>
                  </span>
                </label>
              )}
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setPreview(null)} disabled={importing}>
              Cancel
            </Button>
            <Button
              variant={importMode === "replace" ? "destructive" : "default"}
              onClick={handleImport}
              disabled={importing}
            >
              {importing
                ? "Importing…"
                : importMode === "replace"
                  ? "Replace ledger"
                  : "Merge into ledger"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
