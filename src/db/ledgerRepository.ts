import { db } from "./db";
import { getDeviceId, newId } from "@/lib/device";
import type {
  EventPayloads,
  EventType,
  LedgerEvent,
  ProjectChanges,
  ProjectSchedule,
} from "@/domain/types";

export interface AppendEventInput<T extends EventType = EventType> {
  projectId: string;
  type: T;
  occurredAt?: string;
  recordedAt?: string;
  payload?: EventPayloads[T];
  comment?: string;
  targetEventId?: string;
  importedFrom?: "v1";
  id?: string;
}

function requireComment(comment: string | undefined, action: string): string {
  const trimmed = comment?.trim() ?? "";
  if (trimmed.length < 1) {
    throw new Error(`A comment is mandatory when ${action}.`);
  }
  return trimmed;
}

export function buildEvent<T extends EventType>(input: AppendEventInput<T>): LedgerEvent<T> {
  const now = new Date().toISOString();
  const recordedAt = input.recordedAt ?? now;
  const occurredAt = input.occurredAt ?? recordedAt;
  const deviceId = getDeviceId();
  const comment = input.comment?.trim() ? input.comment.trim() : undefined;

  if (input.type === "PUNCH_CORRECTED") {
    if (!input.targetEventId) throw new Error("A correction must reference a target entry.");
    requireComment(comment, "correcting an entry");
  }
  if (input.type === "PUNCH_VOIDED") {
    if (!input.targetEventId) throw new Error("A void must reference a target entry.");
    requireComment(comment, "voiding an entry");
  }
  if (
    (input.type === "PUNCH_IN" ||
      input.type === "PUNCH_OUT" ||
      input.type === "BREAK_START" ||
      input.type === "BREAK_END") &&
    (input.payload as { source?: string } | undefined)?.source === "manual"
  ) {
    requireComment(comment, "adding a manual punch");
  }

  return {
    id: input.id ?? newId(),
    projectId: input.projectId,
    type: input.type,
    occurredAt,
    recordedAt,
    deviceId,
    payload: (input.payload ?? {}) as EventPayloads[T],
    ...(comment ? { comment } : {}),
    ...(input.targetEventId ? { targetEventId: input.targetEventId } : {}),
    ...(input.importedFrom ? { importedFrom: input.importedFrom } : {}),
    schemaVersion: 1,
  };
}

/** Only append exists. There is deliberately no update or delete API for ledger events. */
export async function appendEvent<T extends EventType>(input: AppendEventInput<T>): Promise<LedgerEvent<T>> {
  const event = buildEvent(input);
  await db.events.add(event);
  return event;
}

export async function appendEvents(events: LedgerEvent[]): Promise<void> {
  await db.events.bulkAdd(events);
}

export async function createProject(input: {
  name: string;
  shiftMinutes: number;
  breakMinutes: number;
  color: string;
  schedule: ProjectSchedule | null;
}): Promise<string> {
  const projectId = newId();
  await appendEvent({
    projectId,
    type: "PROJECT_CREATED",
    payload: {
      name: input.name.trim(),
      shiftMinutes: input.shiftMinutes,
      breakMinutes: input.breakMinutes,
      color: input.color,
      schedule: input.schedule,
    },
  });
  return projectId;
}

export async function updateProject(
  projectId: string,
  changes: ProjectChanges,
  comment?: string
): Promise<void> {
  await appendEvent({
    projectId,
    type: "PROJECT_UPDATED",
    payload: { changes },
    ...(comment?.trim() ? { comment: comment.trim() } : {}),
  });
}

export async function setProjectArchived(
  projectId: string,
  archived: boolean,
  comment?: string
): Promise<void> {
  await appendEvent({
    projectId,
    type: archived ? "PROJECT_ARCHIVED" : "PROJECT_RESTORED",
    comment,
  });
}

export async function recordPunch(
  projectId: string,
  type: "PUNCH_IN" | "PUNCH_OUT" | "BREAK_START" | "BREAK_END",
  source: "timer" | "manual" | "import" = "timer",
  occurredAt?: string,
  comment?: string
): Promise<LedgerEvent> {
  return appendEvent({
    projectId,
    type,
    occurredAt,
    payload: { source } as EventPayloads[typeof type],
    comment,
  });
}

export async function addManualSession(input: {
  projectId: string;
  inAt: string;
  outAt: string;
  comment: string;
}): Promise<void> {
  if (new Date(input.outAt).getTime() <= new Date(input.inAt).getTime()) {
    throw new Error("Punch-out must be after punch-in.");
  }
  const comment = requireComment(input.comment, "adding a manual session");
  const inEvent = buildEvent({
    projectId: input.projectId,
    type: "PUNCH_IN",
    occurredAt: input.inAt,
    payload: { source: "manual" },
    comment,
  });
  const outEvent = buildEvent({
    projectId: input.projectId,
    type: "PUNCH_OUT",
    occurredAt: input.outAt,
    payload: { source: "manual" },
    comment,
  });
  await db.transaction("rw", db.events, async () => {
    await db.events.bulkAdd([inEvent, outEvent]);
  });
}

export async function correctPunch(input: {
  target: LedgerEvent;
  newOccurredAt: string;
  comment: string;
}): Promise<void> {
  const comment = requireComment(input.comment, "correcting an entry");
  await appendEvent({
    projectId: input.target.projectId,
    type: "PUNCH_CORRECTED",
    occurredAt: new Date().toISOString(),
    targetEventId: input.target.id,
    payload: { newOccurredAt: input.newOccurredAt },
    comment,
  });
}

export async function voidPunch(input: { target: LedgerEvent; comment: string }): Promise<void> {
  const comment = requireComment(input.comment, "voiding an entry");
  await appendEvent({
    projectId: input.target.projectId,
    type: "PUNCH_VOIDED",
    occurredAt: new Date().toISOString(),
    targetEventId: input.target.id,
    comment,
  });
}

export async function importLedgerEvents(
  events: LedgerEvent[],
  mode: "merge" | "replace"
): Promise<{ imported: number; skipped: number }> {
  let imported = 0;
  let skipped = 0;
  await db.transaction("rw", db.events, async () => {
    if (mode === "replace") {
      await db.events.clear();
      await db.events.bulkAdd(events);
      imported = events.length;
      return;
    }
    const existingIds = new Set((await db.events.toCollection().primaryKeys()) as string[]);
    const fresh: LedgerEvent[] = [];
    for (const event of events) {
      if (existingIds.has(event.id)) {
        skipped += 1;
      } else {
        existingIds.add(event.id);
        fresh.push(event);
      }
    }
    if (fresh.length) await db.events.bulkAdd(fresh);
    imported = fresh.length;
  });
  return { imported, skipped };
}
