import { useMemo } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db } from "@/db/db";
import { projectLedger } from "@/domain/ledger";
import type { LedgerEvent } from "@/domain/types";

export function useEvents(): { events: LedgerEvent[]; loading: boolean } {
  const events = useLiveQuery(() => db.events.toArray(), []);
  return { events: events ?? [], loading: events === undefined };
}

export function useLedger() {
  const { events, loading } = useEvents();
  const projection = useMemo(() => projectLedger(events), [events]);
  return { projection, events, loading };
}
