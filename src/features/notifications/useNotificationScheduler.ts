import { useEffect, useRef } from "react";
import { useLedger } from "@/hooks/useLedger";
import { useNow } from "@/hooks/useNow";
import { getNotificationPermission, showLocalNotification } from "@/lib/notifications";
import { getSessionMetrics } from "@/domain/ledger";
import { useNotificationStore } from "@/stores/notificationStore";
import { notificationDefinitions } from "./registry";

const FIRED_KEY = "attendance-log:fired-notifications";
const MAX_FIRED = 600;

function loadFired(): Set<string> {
  if (typeof localStorage === "undefined") return new Set();
  try {
    const raw = localStorage.getItem(FIRED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw) as unknown;
    return new Set(Array.isArray(parsed) ? (parsed as string[]) : []);
  } catch {
    return new Set();
  }
}

function saveFired(set: Set<string>) {
  const values = [...set];
  const trimmed = values.length > MAX_FIRED ? values.slice(values.length - MAX_FIRED) : values;
  try {
    localStorage.setItem(FIRED_KEY, JSON.stringify(trimmed));
  } catch {
    // storage full — ignore
  }
}

/**
 * Evaluates the notification registry on the shared tick and delivers local
 * notifications while the app is running (open tab or installed PWA in background).
 */
export function useNotificationScheduler(): void {
  const { projection } = useLedger();
  const now = useNow();
  const masterEnabled = useNotificationStore((s) => s.masterEnabled);
  const enabled = useNotificationStore((s) => s.enabled);
  const params = useNotificationStore((s) => s.params);
  const firedRef = useRef<Set<string> | null>(null);

  useEffect(() => {
    if (firedRef.current == null) firedRef.current = loadFired();
  }, []);

  useEffect(() => {
    if (!masterEnabled) return;
    if (getNotificationPermission() !== "granted") return;
    const fired = firedRef.current;
    if (!fired) return;

    let added = false;

    for (const project of projection.projects) {
      if (project.archived) continue;
      const session = projection.activeByProject.get(project.id) ?? null;
      const metrics = session
        ? getSessionMetrics(session, project.shiftMinutes, now)
        : null;

      for (const definition of notificationDefinitions) {
        const isEnabled = enabled[definition.id] ?? definition.defaultEnabled;
        if (!isEnabled) continue;

        const resolvedParams: Record<string, number> = {};
        for (const param of definition.params ?? []) {
          resolvedParams[param.key] = params[definition.id]?.[param.key] ?? param.defaultValue;
        }

        const message = definition.evaluate(
          { now, project, session, metrics },
          resolvedParams
        );
        if (!message) continue;
        if (fired.has(message.dedupeKey)) continue;

        fired.add(message.dedupeKey);
        added = true;
        void showLocalNotification(message.title, {
          body: message.body,
          tag: message.tag,
          url: message.url,
        });
      }
    }

    if (added) saveFired(fired);
  }, [projection, now, masterEnabled, enabled, params]);
}
