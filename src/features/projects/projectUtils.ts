import type { Project } from "@/domain/types";
import { weekdayShort } from "@/domain/time";

export function describeSchedule(project: Project): string {
  if (!project.schedule) return "No weekly schedule";
  const days = [...project.schedule.days].sort((a, b) => a - b);
  let dayLabel: string;
  if (days.length === 7) {
    dayLabel = "Every day";
  } else if (days.length === 5 && [1, 2, 3, 4, 5].every((d) => days.includes(d))) {
    dayLabel = "Mon–Fri";
  } else {
    const ordered = [1, 2, 3, 4, 5, 6, 0].filter((d) => days.includes(d));
    dayLabel = ordered.map(weekdayShort).join(", ");
  }
  return `${dayLabel} · starts ${project.schedule.startTime}`;
}

export function describeShift(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}
