import Dexie, { type Table } from "dexie";
import type { LedgerEvent } from "@/domain/types";

export class AttendanceDB extends Dexie {
  events!: Table<LedgerEvent, string>;

  constructor() {
    super("attendance-log");
    this.version(1).stores({
      events: "id, projectId, type, recordedAt, occurredAt, targetEventId",
    });
  }
}

export const db = new AttendanceDB();
