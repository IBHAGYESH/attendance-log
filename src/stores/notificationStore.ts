import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface NotificationPreferences {
  masterEnabled: boolean;
  enabled: Record<string, boolean>;
  params: Record<string, Record<string, number>>;
}

interface NotificationStore extends NotificationPreferences {
  setMasterEnabled: (enabled: boolean) => void;
  setNotificationEnabled: (id: string, enabled: boolean) => void;
  setNotificationParam: (id: string, key: string, value: number) => void;
  reset: () => void;
}

const defaults: NotificationPreferences = {
  masterEnabled: true,
  enabled: {},
  params: {},
};

export const useNotificationStore = create<NotificationStore>()(
  persist(
    (set) => ({
      ...defaults,
      setMasterEnabled: (masterEnabled) => set({ masterEnabled }),
      setNotificationEnabled: (id, enabled) =>
        set((state) => ({ enabled: { ...state.enabled, [id]: enabled } })),
      setNotificationParam: (id, key, value) =>
        set((state) => ({
          params: {
            ...state.params,
            [id]: { ...(state.params[id] ?? {}), [key]: value },
          },
        })),
      reset: () => set({ ...defaults }),
    }),
    { name: "attendance-log:notifications" }
  )
);
