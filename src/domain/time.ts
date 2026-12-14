const pad = (n: number) => String(n).padStart(2, "0");

/** Local calendar day key: YYYY-MM-DD */
export function localDayKey(date: Date | number | string): string {
  const d = date instanceof Date ? date : new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function parseDayKey(dayKey: string): Date {
  const [y, m, d] = dayKey.split("-").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1);
}

/** Formats milliseconds as HH:MM:SS (hours can exceed 24) */
export function formatClock(ms: number): string {
  const safe = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(safe / 3600);
  const m = Math.floor((safe % 3600) / 60);
  const s = safe % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Compact human duration: 6h 24m / 45m / 0m */
export function formatDuration(ms: number, opts: { compact?: boolean } = {}): string {
  const totalMinutes = Math.max(0, Math.round(ms / 60000));
  const h = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  if (opts.compact && h === 0) return `${m}m`;
  if (opts.compact && m === 0) return `${h}h`;
  if (h === 0) return `${m}m`;
  return `${h}h ${m}m`;
}

export function formatMinutes(minutes: number): string {
  const total = Math.max(0, Math.round(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h && m) return `${h}h ${m}m`;
  if (h) return `${h}h`;
  return `${m}m`;
}

export function formatTime(ms: number | null | undefined): string {
  if (ms == null || Number.isNaN(ms)) return "—";
  const d = new Date(ms);
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function formatTimeWithSeconds(ms: number | null | undefined): string {
  if (ms == null || Number.isNaN(ms)) return "—";
  const d = new Date(ms);
  return d.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

export function formatDateTime(ms: number | string | null | undefined): string {
  if (ms == null) return "—";
  const d = new Date(ms);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString([], {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatLongDate(date: Date | number | string): string {
  return new Date(date).toLocaleDateString([], {
    weekday: "long",
    month: "long",
    day: "numeric",
    year: "numeric",
  });
}

/** Convert Date -> value for <input type="datetime-local"> in local time */
export function toDateTimeLocalValue(date: Date | number): string {
  const d = new Date(date);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Parse <input type="datetime-local"> value in local time -> ISO string */
export function fromDateTimeLocalValue(value: string): string {
  const [datePart, timePart = "00:00"] = value.split("T");
  const [y, m, d] = datePart.split("-").map(Number);
  const [hh, mm] = timePart.split(":").map(Number);
  return new Date(y, (m ?? 1) - 1, d ?? 1, hh ?? 0, mm ?? 0, 0, 0).toISOString();
}

export function toTimeInputValue(date: Date | number): string {
  const d = new Date(date);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** Generate a local timestamp for a given day key and HH:mm time */
export function combineDayAndTime(dayKey: string, time: string): Date {
  const base = parseDayKey(dayKey);
  const [hh, mm] = time.split(":").map(Number);
  base.setHours(hh ?? 0, mm ?? 0, 0, 0);
  return base;
}

/** Scheduled start timestamp for a given calendar day, respecting the project schedule */
export function scheduledStartForDay(
  schedule: { days: number[]; startTime: string } | null,
  day: Date
): number | null {
  if (!schedule || !schedule.days.includes(day.getDay())) return null;
  const [hh, mm] = schedule.startTime.split(":").map(Number);
  const start = new Date(day);
  start.setHours(hh ?? 0, mm ?? 0, 0, 0);
  return start.getTime();
}

export function startOfLocalDay(date: Date | number): number {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

export function addDays(date: Date | number, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}

export function dayRangeKeys(days: number, end: Date = new Date()): string[] {
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    keys.push(localDayKey(addDays(end, -i)));
  }
  return keys;
}

export function weekdayShort(day: number): string {
  return ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][day] ?? "";
}

export function weekdayLong(day: number): string {
  return ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][day] ?? "";
}
