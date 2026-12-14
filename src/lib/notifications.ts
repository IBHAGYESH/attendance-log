export type NotificationPermissionState = NotificationPermission | "unsupported";

export function notificationsSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

export function getNotificationPermission(): NotificationPermissionState {
  if (!notificationsSupported()) return "unsupported";
  return Notification.permission;
}

export async function requestNotificationPermission(): Promise<NotificationPermissionState> {
  if (!notificationsSupported()) return "unsupported";
  if (Notification.permission === "granted") return "granted";
  if (Notification.permission === "denied") return "denied";
  try {
    return await Notification.requestPermission();
  } catch {
    return Notification.permission;
  }
}

export interface LocalNotificationOptions {
  body?: string;
  tag?: string;
  url?: string;
  icon?: string;
}

export async function showLocalNotification(
  title: string,
  options: LocalNotificationOptions = {}
): Promise<boolean> {
  if (!notificationsSupported() || Notification.permission !== "granted") return false;
  const icon = options.icon ?? "/icons/icon-192.png";
  const data = { url: options.url ?? "/track" };

  try {
    if ("serviceWorker" in navigator) {
      const registration = await navigator.serviceWorker.getRegistration();
      if (registration) {
        await registration.showNotification(title, {
          body: options.body,
          icon,
          badge: icon,
          tag: options.tag,
          data,
          renotify: Boolean(options.tag),
        } as NotificationOptions);
        return true;
      }
    }
  } catch {
    // fall through to the page Notification API
  }

  try {
    const notification = new Notification(title, {
      body: options.body,
      icon,
      tag: options.tag,
      data,
    });
    notification.onclick = () => {
      window.focus();
      notification.close();
    };
    return true;
  } catch {
    return false;
  }
}
