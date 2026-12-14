import { useEffect, useState } from "react";
import { toast } from "sonner";
import { ArchiveRestore } from "lucide-react";
import {
  detectLegacyData,
  isLegacyMigrationHandled,
  markLegacyMigration,
  type LegacyMigrationPreview,
} from "@/db/legacyMigration";
import { importLedgerEvents } from "@/db/ledgerRepository";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function LegacyMigrationDialog() {
  const [preview, setPreview] = useState<LegacyMigrationPreview | null>(null);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (isLegacyMigrationHandled()) return;
    const detected = detectLegacyData();
    if (detected) {
      setPreview(detected);
      setOpen(true);
    }
  }, []);

  const handleImport = async () => {
    if (!preview) return;
    setBusy(true);
    try {
      const result = await importLedgerEvents(preview.events, "merge");
      markLegacyMigration("imported");
      toast.success(`Imported ${result.imported} legacy entries`, {
        description: "Your old localStorage keys were kept untouched as a backup.",
      });
      setOpen(false);
    } catch {
      toast.error("Could not import legacy data. Your old data is still safe.");
    } finally {
      setBusy(false);
    }
  };

  const handleDismiss = () => {
    markLegacyMigration("dismissed");
    setOpen(false);
  };

  return (
    <Dialog open={open} onOpenChange={(next) => !next && handleDismiss()}>
      <DialogContent>
        <DialogHeader>
          <div className="mb-1 flex size-11 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <ArchiveRestore className="size-5" />
          </div>
          <DialogTitle>Import your old attendance data?</DialogTitle>
          <DialogDescription>
            We found data from the previous version of Attendance Log on this device. It can be
            converted into immutable ledger entries. Your original encrypted data stays untouched
            as a backup.
          </DialogDescription>
        </DialogHeader>
        {preview && (
          <div className="rounded-xl border border-border bg-muted/50 p-4 text-sm">
            <div className="grid grid-cols-3 gap-3 text-center">
              <div>
                <div className="font-display text-xl font-bold">{preview.projects.length}</div>
                <div className="text-xs text-muted-foreground">Projects</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold">{preview.dayCount}</div>
                <div className="text-xs text-muted-foreground">Day logs</div>
              </div>
              <div>
                <div className="font-display text-xl font-bold">{preview.eventCount}</div>
                <div className="text-xs text-muted-foreground">Entries</div>
              </div>
            </div>
            <div className="mt-4 space-y-1 border-t border-border pt-3">
              {preview.projects.map((project) => (
                <div key={project.id} className="flex items-center justify-between gap-4 text-xs">
                  <span className="truncate font-medium">{project.name}</span>
                  <span className="shrink-0 text-muted-foreground">{project.dayCount} day(s)</span>
                </div>
              ))}
            </div>
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" onClick={handleDismiss} disabled={busy}>
            Not now
          </Button>
          <Button onClick={handleImport} disabled={busy}>
            {busy ? "Importing…" : `Import ${preview?.eventCount ?? 0} entries`}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
