import { useSyncExternalStore } from "react";

let current = Date.now();
const listeners = new Set<() => void>();
let started = false;

function emit() {
  current = Date.now();
  listeners.forEach((listener) => listener());
}

function startTicker() {
  if (started || typeof window === "undefined") return;
  started = true;
  try {
    const worker = new Worker(new URL("../workers/ticker.worker.ts", import.meta.url), {
      type: "module",
    });
    worker.onmessage = () => emit();
    worker.postMessage("start");
  } catch {
    setInterval(emit, 1000);
  }
}

function subscribe(listener: () => void) {
  startTicker();
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return current;
}

/** Shared 1-second clock powered by a lightweight Web Worker (no drift accumulation). */
export function useNow(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
