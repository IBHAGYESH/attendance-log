const DEVICE_KEY = "attendance-log:device-id";

export function getDeviceId(): string {
  if (typeof localStorage === "undefined") return "server";
  const existing = localStorage.getItem(DEVICE_KEY);
  if (existing) return existing;
  const id = newId();
  localStorage.setItem(DEVICE_KEY, id);
  return id;
}

export function newId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `id-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}
