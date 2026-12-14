/// <reference lib="webworker" />
import { cleanupOutdatedCaches, createHandlerBoundToURL, precacheAndRoute } from "workbox-precaching";
import { NavigationRoute, registerRoute } from "workbox-routing";
import { clientsClaim } from "workbox-core";

declare const self: ServiceWorkerGlobalScope;

cleanupOutdatedCaches();

const precacheManifest = (self as unknown as { __WB_MANIFEST: Array<{ url: string; revision?: string | null }> }).__WB_MANIFEST;
precacheAndRoute(precacheManifest);

// SPA navigation fallback: serve the precached app shell for every route while offline.
registerRoute(new NavigationRoute(createHandlerBoundToURL("index.html")));

self.skipWaiting();
clientsClaim();

self.addEventListener("message", (event) => {
  if (event.data && (event.data as { type?: string }).type === "SKIP_WAITING") {
    void self.skipWaiting();
  }
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const targetUrl = ((event.notification.data as { url?: string } | undefined)?.url) ?? "/track";
  event.waitUntil(
    (async () => {
      const clientList = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      for (const client of clientList) {
        if ("focus" in client) {
          try {
            if ("navigate" in client) {
              await client.navigate(targetUrl);
            }
          } catch {
            // navigation may be restricted; still focus the app
          }
          await client.focus();
          return;
        }
      }
      await self.clients.openWindow(targetUrl);
    })()
  );
});
