"use client";

import { useEffect, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import {
  getNotificationsControllerFindAllQueryKey,
  getNotificationsControllerUnreadCountQueryKey,
  useNotificationsControllerRegisterDevice,
} from "@/app/api/endpoints";
import {
  firebaseVapidKey,
  getFirebaseMessaging,
  isFirebaseConfigured,
} from "@/lib/firebase";

export type PushStatus = "unsupported" | "disabled" | "denied" | "granted";

export function usePushNotifications() {
  const queryClient = useQueryClient();
  const [status, setStatus] = useState<PushStatus>(
    isFirebaseConfigured ? "disabled" : "unsupported",
  );
  const { mutateAsync: registerDevice, isPending: isEnabling } =
    useNotificationsControllerRegisterDevice();

  useEffect(() => {
    if (
      !isFirebaseConfigured ||
      typeof window === "undefined" ||
      !("Notification" in window)
    ) {
      setStatus("unsupported");
      return;
    }

    setStatus(
      Notification.permission === "granted"
        ? "granted"
        : Notification.permission === "denied"
          ? "denied"
          : "disabled",
    );

    const onEnabled = () => setStatus("granted");
    window.addEventListener("upclass:push-enabled", onEnabled);

    return () => window.removeEventListener("upclass:push-enabled", onEnabled);
  }, []);

  // Refresh the stored token on every load once permission is granted, so a
  // rotated token never silently breaks push delivery.
  useEffect(() => {
    if (status !== "granted") return;

    let cancelled = false;

    (async () => {
      const messaging = await getFirebaseMessaging();

      if (!messaging || cancelled) return;

      const { getToken } = await import("firebase/messaging");
      const registration = await navigator.serviceWorker.ready;
      const token = await getToken(messaging, {
        vapidKey: firebaseVapidKey,
        serviceWorkerRegistration: registration,
      });

      if (!token || cancelled) return;

      await registerDevice({
        data: { token, userAgent: navigator.userAgent },
      });
    })().catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [status, registerDevice]);

  useEffect(() => {
    if (!isFirebaseConfigured) return;

    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    (async () => {
      const messaging = await getFirebaseMessaging();

      if (!messaging || cancelled) return;

      const { onMessage } = await import("firebase/messaging");

      unsubscribe = onMessage(messaging, () => {
        queryClient.invalidateQueries({
          queryKey: getNotificationsControllerUnreadCountQueryKey(),
        });
        queryClient.invalidateQueries({
          queryKey: getNotificationsControllerFindAllQueryKey(),
        });
      });
    })().catch(() => {});

    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, [queryClient]);

  async function enablePush() {
    try {
      const messaging = await getFirebaseMessaging();

      if (!messaging) {
        setStatus("unsupported");
        return;
      }

      const permission = await Notification.requestPermission();

      if (permission !== "granted") {
        setStatus(permission === "denied" ? "denied" : "disabled");
        return;
      }

      const { getToken } = await import("firebase/messaging");
      const registration = await navigator.serviceWorker.ready;
      const token = await getToken(messaging, {
        vapidKey: firebaseVapidKey,
        serviceWorkerRegistration: registration,
      });

      if (!token) return;

      await registerDevice({
        data: { token, userAgent: navigator.userAgent },
      });
      setStatus("granted");
      window.dispatchEvent(new Event("upclass:push-enabled"));
    } catch {
      // Keep the current status so the user can retry.
    }
  }

  return { status, isEnabling, enablePush };
}
