const CACHE_NAME = "upclass-v1";

// Firebase is only wired into the worker when the registration URL carries a
// firebase config, so the app keeps working without push credentials.
const firebaseConfigParam = new URLSearchParams(self.location.search).get(
  "firebase",
);

if (firebaseConfigParam) {
  try {
    const firebaseConfig = JSON.parse(firebaseConfigParam);

    importScripts(
      "https://www.gstatic.com/firebasejs/10.14.1/firebase-app-compat.js",
      "https://www.gstatic.com/firebasejs/10.14.1/firebase-messaging-compat.js",
    );

    firebase.initializeApp(firebaseConfig);

    firebase.messaging().onBackgroundMessage((payload) => {
      // The SDK already displays notification messages itself (and still calls
      // this handler) — showing again would duplicate the OS notification.
      // Only data-only messages need a manual display.
      if (payload.notification) return;

      self.registration.showNotification(payload.data?.title ?? "Upclass", {
        body: payload.data?.body ?? "",
        icon: "/icons/icon-192.png",
        data: { linkUrl: payload.data?.linkUrl ?? "/notifications" },
      });
    });
  } catch (error) {
    console.warn("Firebase messaging was not initialised in the worker:", error);
  }
}

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("fetch", () => {
  // Chrome's install prompt requires a service worker with a fetch handler.
  // Not calling respondWith lets the network handle every request as usual.
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    Promise.all([
      self.clients.claim(),
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key !== CACHE_NAME)
              .map((key) => caches.delete(key)),
          ),
        ),
    ]),
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const linkUrl = event.notification.data?.linkUrl ?? "/notifications";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((clients) => {
        for (const client of clients) {
          if ("focus" in client) {
            client.navigate(linkUrl);
            return client.focus();
          }
        }

        return self.clients.openWindow(linkUrl);
      }),
  );
});
