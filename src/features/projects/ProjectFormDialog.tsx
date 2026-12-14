import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { createProject, updateProject } from "@/db/ledgerRepository";
import { projectFormSchema, type ProjectFormValues } from "@/domain/schemas";
import { PROJECT_COLORS, type Project } from "@/domain/types";
import { weekdayShort } from "@/domain/time";
import { cn, getErrorMessage } from "@/lib/utils";

const DAY_ORDER = [1, 2, 3, 4, 5, 6, 0];

function defaultsFor(project: Project | null): ProjectFormValues {
  if (!project) {
    return {
      name: "",
      shiftHours: 8,
      shiftExtraMinutes: 0,
      breakMinutes: 30,
      color: PROJECT_COLORS[0],
      scheduleEnabled: false,
      scheduleDays: [1, 2, 3, 4, 5],
      scheduleStartTime: "09:00",
    };
  }
  return {
    name: project.name,
    shiftHours: Math.floor(project.shiftMinutes / 60),
    shiftExtraMinutes: project.shiftMinutes % 60,
    breakMinutes: project.breakMinutes,
    color: project.color,
    scheduleEnabled: Boolean(project.schedule),
    scheduleDays: project.schedule?.days?.length ? project.schedule.days : [1, 2, 3, 4, 5],
    scheduleStartTime: project.schedule?.startTime ?? "09:00",
  };
}

export function ProjectFormDialog({
  open,
  onOpenChange,
  project,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  project: Project | null;
}) {
  const isEdit = Boolean(project);
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors, isSubmitting },
    setError,
  } = useForm<ProjectFormValues>({
    resolver: zodResolver(projectFormSchema),
    defaultValues: defaultsFor(project),
  });

  useEffect(() => {
    if (open) reset(defaultsFor(project));
  }, [open, project, reset]);

  const color = watch("color");
  const scheduleEnabled = watch("scheduleEnabled");
  const scheduleDays = watch("scheduleDays");
  const scheduleStartTime = watch("scheduleStartTime");

  const toggleDay = (day: number) => {
    const next = scheduleDays.includes(day)
      ? scheduleDays.filter((d) => d !== day)
      : [...scheduleDays, day].sort();
    setValue("scheduleDays", next, { shouldValidate: true });
  };

  const onSubmit = async (values: ProjectFormValues) => {
    const shiftMinutes = values.shiftHours * 60 + values.shiftExtraMinutes;
    const schedule = values.scheduleEnabled
      ? { days: [...values.scheduleDays].sort((a, b) => a - b), startTime: values.scheduleStartTime }
      : null;
    try {
      if (project) {
        await updateProject(project.id, {
          name: values.name.trim(),
          shiftMinutes,
          breakMinutes: values.breakMinutes,
          color: values.color,
          schedule,
        });
        toast.success("Project updated");
      } else {
        await createProject({
          name: values.name.trim(),
          shiftMinutes,
          breakMinutes: values.breakMinutes,
          color: values.color,
          schedule,
        });
        toast.success("Project created", { description: "You can now start tracking time." });
      }
      onOpenChange(false);
    } catch (error) {
      setError("root", { message: getErrorMessage(error) });
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        <DialogHeader>
          <DialogTitle>{isEdit ? "Edit project" : "New project"}</DialogTitle>
          <DialogDescription>
            {isEdit
              ? "Changes are recorded in the project's audit ledger as a new event."
              : "Configure your shift duration, break allowance and optional weekly schedule."}
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
          <div className="space-y-2">
            <Label htmlFor="project-name">Project name</Label>
            <Input
              id="project-name"
              placeholder="e.g. Client website, Design sprint…"
              autoFocus
              {...register("name")}
            />
            {errors.name && <p className="text-xs font-medium text-destructive">{errors.name.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="shift-hours">Shift length (hours)</Label>
              <Input
                id="shift-hours"
                type="number"
                min={0}
                max={23}
                inputMode="numeric"
                {...register("shiftHours", { valueAsNumber: true })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="shift-minutes">Extra minutes</Label>
              <Input
                id="shift-minutes"
                type="number"
                min={0}
                max={59}
                inputMode="numeric"
                {...register("shiftExtraMinutes", { valueAsNumber: true })}
              />
            </div>
            {errors.shiftHours && (
              <p className="col-span-2 text-xs font-medium text-destructive">
                {errors.shiftHours.message}
              </p>
            )}
            {errors.shiftExtraMinutes && (
              <p className="col-span-2 text-xs font-medium text-destructive">
                {errors.shiftExtraMinutes.message}
              </p>
            )}
          </div>

          <div className="space-y-2">
            <Label htmlFor="break-minutes">Break allowance</Label>
            <div className="relative">
              <Input
                id="break-minutes"
                type="number"
                min={0}
                max={600}
                inputMode="numeric"
                className="pr-12"
                {...register("breakMinutes", { valueAsNumber: true })}
              />
              <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">
                min
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              Reference allowance for the day. Tracked breaks are logged separately.
            </p>
            {errors.breakMinutes && (
              <p className="text-xs font-medium text-destructive">{errors.breakMinutes.message}</p>
            )}
          </div>

          <div className="space-y-2.5">
            <Label>Accent colour</Label>
            <div className="flex flex-wrap gap-2">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  aria-label={`Choose colour ${c}`}
                  onClick={() => setValue("color", c)}
                  className={cn(
                    "flex size-8 items-center justify-center rounded-full ring-offset-2 ring-offset-card transition-transform hover:scale-110",
                    color === c && "ring-2 ring-foreground"
                  )}
                  style={{ backgroundColor: c }}
                >
                  {color === c && <Check className="size-4 text-white" />}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-3 rounded-2xl border border-border bg-muted/40 p-4">
            <div className="flex items-center justify-between gap-4">
              <div>
                <div className="text-sm font-semibold">Weekly shift schedule</div>
                <p className="text-xs text-muted-foreground">
                  Used for "shift about to start" notifications and shift planning.
                </p>
              </div>
              <Switch
                checked={scheduleEnabled}
                onCheckedChange={(checked) => setValue("scheduleEnabled", checked)}
              />
            </div>
            {scheduleEnabled && (
              <div className="space-y-3 border-t border-border pt-3">
                <div className="flex flex-wrap gap-1.5">
                  {DAY_ORDER.map((day) => {
                    const selected = scheduleDays.includes(day);
                    return (
                      <button
                        key={day}
                        type="button"
                        onClick={() => toggleDay(day)}
                        className={cn(
                          "min-w-11 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors",
                          selected
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-card text-muted-foreground hover:text-foreground"
                        )}
                      >
                        {weekdayShort(day)}
                      </button>
                    );
                  })}
                </div>
                {errors.scheduleDays && (
                  <p className="text-xs font-medium text-destructive">
                    {errors.scheduleDays.message}
                  </p>
                )}
                <div className="flex items-center justify-between gap-4">
                  <Label htmlFor="schedule-start" className="normal-case tracking-normal">
                    Shift start time
                  </Label>
                  <Input
                    id="schedule-start"
                    type="time"
                    className="w-36"
                    value={scheduleStartTime}
                    onChange={(e) => setValue("scheduleStartTime", e.target.value)}
                  />
                </div>
              </div>
            )}
          </div>

          {errors.root && (
            <p className="rounded-xl bg-destructive/10 px-3 py-2 text-xs font-medium text-destructive">
              {errors.root.message}
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Saving…" : isEdit ? "Save changes" : "Create project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
