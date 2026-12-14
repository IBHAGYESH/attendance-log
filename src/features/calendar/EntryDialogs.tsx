import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input, Textarea } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  addManualSession,
  correctPunch,
  recordPunch,
  voidPunch,
} from "@/db/ledgerRepository";
import {
  correctionFormSchema,
  formatZodError,
  manualSessionFormSchema,
  punchFormSchema,
} from "@/domain/schemas";
import {
  formatDateTime,
  fromDateTimeLocalValue,
  toDateTimeLocalValue,
} from "@/domain/time";
import type { LedgerEvent, Project } from "@/domain/types";
import { getErrorMessage } from "@/lib/utils";

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="text-xs font-medium text-destructive">{message}</p>;
}

function ProjectSelect({
  projects,
  value,
  onChange,
}: {
  projects: Project[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Select value={value || undefined} onValueChange={onChange}>
      <SelectTrigger aria-label="Project">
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
  );
}

export function PunchDialog({
  open,
  onOpenChange,
  projects,
  defaultProjectId,
  defaultType = "PUNCH_OUT",
  defaultDate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
  defaultProjectId?: string;
  defaultType?: "PUNCH_IN" | "PUNCH_OUT" | "BREAK_START" | "BREAK_END";
  defaultDate: string;
}) {
  const [projectId, setProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? "");
  const [eventType, setEventType] = useState<string>(defaultType);
  const [occurredAt, setOccurredAt] = useState(defaultDate);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const parsed = punchFormSchema.safeParse({
      projectId,
      eventType,
      occurredAt,
      comment,
    });
    if (!parsed.success) {
      setError(formatZodError(parsed.error));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await recordPunch(
        parsed.data.projectId,
        parsed.data.eventType,
        "manual",
        fromDateTimeLocalValue(parsed.data.occurredAt),
        parsed.data.comment
      );
      toast.success("Missing punch added", { description: "Recorded in the audit ledger." });
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add missing punch</DialogTitle>
          <DialogDescription>
            Append a new punch to the ledger. A comment is mandatory so the audit trail explains
            why it was added.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Project</Label>
            <ProjectSelect projects={projects} value={projectId} onChange={setProjectId} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>Punch type</Label>
              <Select value={eventType} onValueChange={setEventType}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PUNCH_IN">Punch in</SelectItem>
                  <SelectItem value="PUNCH_OUT">Punch out</SelectItem>
                  <SelectItem value="BREAK_START">Break start</SelectItem>
                  <SelectItem value="BREAK_END">Break end</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="punch-time">Date & time</Label>
              <Input
                id="punch-time"
                type="datetime-local"
                value={occurredAt}
                onChange={(e) => setOccurredAt(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="punch-comment">Comment (required)</Label>
            <Textarea
              id="punch-comment"
              placeholder="e.g. Forgot to punch out after the client call"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <FieldError message={error ?? undefined} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || projects.length === 0}>
            {busy ? "Adding…" : "Add punch"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function ManualSessionDialog({
  open,
  onOpenChange,
  projects,
  defaultProjectId,
  defaultIn,
  defaultOut,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  projects: Project[];
  defaultProjectId?: string;
  defaultIn: string;
  defaultOut: string;
}) {
  const [projectId, setProjectId] = useState(defaultProjectId ?? projects[0]?.id ?? "");
  const [inAt, setInAt] = useState(defaultIn);
  const [outAt, setOutAt] = useState(defaultOut);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const parsed = manualSessionFormSchema.safeParse({ projectId, inAt, outAt, comment });
    if (!parsed.success) {
      setError(formatZodError(parsed.error));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await addManualSession({
        projectId: parsed.data.projectId,
        inAt: fromDateTimeLocalValue(parsed.data.inAt),
        outAt: fromDateTimeLocalValue(parsed.data.outAt),
        comment: parsed.data.comment,
      });
      toast.success("Manual session added", { description: "Recorded in the audit ledger." });
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add manual session</DialogTitle>
          <DialogDescription>
            Record a session you forgot to track. Both punches and your reason are stored as new
            ledger entries — nothing existing is edited.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label>Project</Label>
            <ProjectSelect projects={projects} value={projectId} onChange={setProjectId} />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="manual-in">Punch in</Label>
              <Input
                id="manual-in"
                type="datetime-local"
                value={inAt}
                onChange={(e) => setInAt(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="manual-out">Punch out</Label>
              <Input
                id="manual-out"
                type="datetime-local"
                value={outAt}
                onChange={(e) => setOutAt(e.target.value)}
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="manual-comment">Comment (required)</Label>
            <Textarea
              id="manual-comment"
              placeholder="e.g. Worked from the client's office and missed the timer"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <FieldError message={error ?? undefined} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy || projects.length === 0}>
            {busy ? "Adding…" : "Add session"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function CorrectionDialog({
  open,
  onOpenChange,
  target,
  currentEffectiveIso,
  projectName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: LedgerEvent;
  currentEffectiveIso: string;
  projectName: string;
}) {
  const [newTime, setNewTime] = useState(toDateTimeLocalValue(new Date(currentEffectiveIso)));
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const label = useMemo(() => {
    if (target.type === "PUNCH_IN") return "Punch in";
    if (target.type === "PUNCH_OUT") return "Punch out";
    if (target.type === "BREAK_START") return "Break start";
    if (target.type === "BREAK_END") return "Break end";
    return target.type;
  }, [target.type]);

  const submit = async () => {
    const parsed = correctionFormSchema.safeParse({ newOccurredAt: newTime, comment });
    if (!parsed.success) {
      setError(formatZodError(parsed.error));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await correctPunch({
        target,
        newOccurredAt: fromDateTimeLocalValue(parsed.data.newOccurredAt),
        comment: parsed.data.comment,
      });
      toast.success("Correction appended", {
        description: "The original entry remains visible in the history.",
      });
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Correct {label.toLowerCase()}</DialogTitle>
          <DialogDescription>
            {projectName} · {formatDateTime(currentEffectiveIso)}. This appends a correction event;
            the original entry is never modified or deleted.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs">
            <div className="text-muted-foreground">Current effective time</div>
            <div className="mt-0.5 font-semibold">{formatDateTime(currentEffectiveIso)}</div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="correction-time">New time</Label>
            <Input
              id="correction-time"
              type="datetime-local"
              value={newTime}
              onChange={(e) => setNewTime(e.target.value)}
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="correction-comment">Reason for correction (required)</Label>
            <Textarea
              id="correction-comment"
              placeholder="e.g. I actually started at 09:15, not 09:00"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
            />
          </div>
          <FieldError message={error ?? undefined} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button onClick={submit} disabled={busy}>
            {busy ? "Correcting…" : "Append correction"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export function VoidDialog({
  open,
  onOpenChange,
  target,
  projectName,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  target: LedgerEvent;
  projectName: string;
}) {
  const [comment, setComment] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    setComment("");
    setError(null);
  }, [target.id]);

  const submit = async () => {
    if (comment.trim().length < 3) {
      setError("A comment is required (minimum 3 characters).");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await voidPunch({ target, comment });
      toast.success("Entry voided", {
        description: "The entry is excluded from totals but kept in the audit history.",
      });
      onOpenChange(false);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertTriangle className="size-5 text-destructive" />
            Void this entry?
          </DialogTitle>
          <DialogDescription>
            {projectName} · {formatDateTime(target.occurredAt)}. Voiding appends a new event that
            excludes the entry from calculations. The original entry stays in the audit history
            forever.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-2">
          <Label htmlFor="void-comment">Reason for voiding (required)</Label>
          <Textarea
            id="void-comment"
            placeholder="e.g. Duplicate punch added by mistake"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
          />
          <FieldError message={error ?? undefined} />
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={busy}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={submit} disabled={busy}>
            {busy ? "Voiding…" : "Void entry"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
