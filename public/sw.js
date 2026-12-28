// Messaging-only worker: preserve the existing push subscription and scope.
// Never cache navigation HTML, /api/ responses, or development modules.
// No fetch handler: request.mode === "navigate" and
// url.pathname.startsWith("/api/") always use the network, including
// url.pathname.includes("supabase").
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.allSettled(names.filter((name) => name.startsWith("health-indicator-static-")).map((name) => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener("push", (event) => {
  // Deliberately ignore push payload content. Health reminders displayed by the
  // operating system must stay generic and must not expose medication names,
  // doses, diagnoses, measurements, or other sensitive health information.
  event.waitUntil(
    self.registration.showNotification("مؤشر صحي", {
      body: "لديك تذكير صحي مسجل. افتح التطبيق لمراجعته.",
      icon: "/pwa-192.png",
      badge: "/pwa-192.png",
      tag: "health-indicator-reminder",
      renotify: false,
      data: { url: "/journal" },
    }),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  event.waitUntil((async () => {
    let windows = [];
    try {
      windows = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    } catch {
      // The existing-window list can disappear during browser/app lifecycle changes.
    }

    let fallback = null;
    for (const client of windows) {
      if (!("focus" in client)) continue;
      if (!fallback) fallback = client;
      try {
        if ("navigate" in client) {
          const destination = await client.navigate("/journal");
          if (destination && "focus" in destination) {
            await destination.focus();
            return;
          }
        }
      } catch {
        // One closing or failed window must not prevent opening the journal.
      }
    }

    try {
      const opened = await self.clients.openWindow("/journal");
      if (opened) return;
    } catch {
      // Browser restrictions can deny creation of a new window.
    }
    if (fallback) {
      try {
        // Last resort: show any available app window; never promise delivery or navigation.
        await fallback.focus();
      } catch {
        // The app may have closed after the notification was clicked.
      }
    }
  })());
});

