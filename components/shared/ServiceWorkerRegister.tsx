"use client";

import { useEffect } from "react";
import { getFirebaseConfigJson } from "@/lib/firebase";

export default function ServiceWorkerRegister() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      const firebaseConfig = getFirebaseConfigJson();
      const swUrl = firebaseConfig
        ? `/sw.js?firebase=${encodeURIComponent(firebaseConfig)}`
        : "/sw.js";

      navigator.serviceWorker
        .register(swUrl)
        .then((registration) => {
          console.log("Service Worker registered:", registration.scope);
        })
        .catch((error) => {
          console.error("Service Worker registration failed:", error);
        });
    }
  }, []);

  return null;
}
