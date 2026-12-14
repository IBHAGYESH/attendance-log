import { z } from "zod";
import { EVENT_TYPES } from "./types";

export const projectScheduleSchema = z.object({
  days: z.array(z.number().int().min(0).max(6)).min(1).max(7),
  startTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm format"),
});

export const projectFormSchema = z
  .object({
    name: z.string().trim().min(1, "Project name is required").max(60, "Name is too long"),
    shiftHours: z.number().min(0, "Hours cannot be negative").max(23, "Maximum 23 hours"),
    shiftExtraMinutes: z.number().min(0, "Minutes cannot be negative").max(59, "Maximum 59 minutes"),
    breakMinutes: z.number().min(0, "Break time cannot be negative").max(600, "Maximum 600 minutes"),
    color: z.string().min(4),
    scheduleEnabled: z.boolean(),
    scheduleDays: z.array(z.number().int().min(0).max(6)),
    scheduleStartTime: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Use HH:mm format"),
  })
  .refine((v) => v.shiftHours * 60 + v.shiftExtraMinutes >= 1, {
    message: "Shift length must be at least 1 minute",
    path: ["shiftHours"],
  })
  .refine((v) => !v.scheduleEnabled || v.scheduleDays.length > 0, {
    message: "Pick at least one working day",
    path: ["scheduleDays"],
  });

export type ProjectFormValues = z.infer<typeof projectFormSchema>;

export const projectChangesSchema = z.object({
  name: z.string().trim().min(1).max(60).optional(),
  shiftMinutes: z.number().min(1).max(24 * 60).optional(),
  breakMinutes: z.number().min(0).max(600).optional(),
  color: z.string().min(4).optional(),
  schedule: projectScheduleSchema.nullable().optional(),
});

export const eventTypeSchema = z.enum(EVENT_TYPES);

export const ledgerEventSchema = z.object({
  id: z.string().min(1),
  projectId: z.string().min(1),
  type: eventTypeSchema,
  occurredAt: z.string().min(1),
  recordedAt: z.string().min(1),
  deviceId: z.string().min(1),
  payload: z.record(z.string(), z.unknown()),
  comment: z.string().optional(),
  targetEventId: z.string().optional(),
  importedFrom: z.literal("v1").optional(),
  schemaVersion: z.literal(1),
});

export const backupPayloadSchema = z.object({
  format: z.literal("attendance-log"),
  schemaVersion: z.number().int().min(1).max(2),
  exportedAt: z.string().min(1),
  appVersion: z.string().optional(),
  scope: z.enum(["all", "project"]).optional(),
  projectId: z.string().optional(),
  events: z.array(ledgerEventSchema),
  settings: z
    .object({
      theme: z.enum(["light", "dark", "system"]).optional(),
      notifications: z.unknown().optional(),
    })
    .optional(),
});

export const punchFormSchema = z.object({
  projectId: z.string().min(1, "Select a project"),
  eventType: z.enum(["PUNCH_IN", "PUNCH_OUT", "BREAK_START", "BREAK_END"]),
  occurredAt: z.string().min(1, "Date and time are required"),
  comment: z.string().trim().min(3, "A comment is required (minimum 3 characters)"),
});

export const correctionFormSchema = z.object({
  newOccurredAt: z.string().min(1, "Date and time are required"),
  comment: z.string().trim().min(3, "A comment is required (minimum 3 characters)"),
});

export const manualSessionFormSchema = z.object({
  projectId: z.string().min(1, "Select a project"),
  inAt: z.string().min(1, "Punch-in time is required"),
  outAt: z.string().min(1, "Punch-out time is required"),
  comment: z.string().trim().min(3, "A comment is required (minimum 3 characters)"),
});

export function formatZodError(error: z.ZodError): string {
  return error.issues[0]?.message ?? "Invalid input";
}
