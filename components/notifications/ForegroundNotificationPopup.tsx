"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LuBell, LuX } from "react-icons/lu";

import {
  getNotificationsControllerUnreadCountQueryKey,
  notificationsControllerFindAll,
  useNotificationsControllerMarkRead,
  useNotificationsControllerUnreadCount,
} from "@/app/api/endpoints";
import type { NotificationDto } from "@/app/api/schemas";

const AUTO_DISMISS_MS = 6000;

// Shows a small in-app popup whenever the unread count grows while the app is
// open. FCM foreground messages invalidate the count query, so the popup also
// fires immediately once push is configured.
export default function ForegroundNotificationPopup() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [popup, setPopup] = useState<NotificationDto | null>(null);
  const previousCount = useRef<number | null>(null);
  const seenIds = useRef(new Set<string>());
  const { mutateAsync: markRead } = useNotificationsControllerMarkRead();

  const unreadQuery = useNotificationsControllerUnreadCount({
    query: { refetchInterval: 30_000, refetchOnWindowFocus: true },
  });
  const unreadCount = unreadQuery.data?.data.count ?? 0;
  const loaded = unreadQuery.data !== undefined;

  useEffect(() => {
    if (!loaded) return;

    if (
      previousCount.current !== null &&
      unreadCount > previousCount.current
    ) {
      notificationsControllerFindAll({ limit: 1, offset: 0, status: "UNREAD" })
        .then((response) => {
          const latest = response.data[0];

          if (!latest || seenIds.current.has(latest.id)) return;

          seenIds.current.add(latest.id);
          setPopup(latest);
        })
        .catch(() => {});
    }

    previousCount.current = unreadCount;
  }, [loaded, unreadCount]);

  useEffect(() => {
    if (!popup) return;

    const timer = window.setTimeout(() => setPopup(null), AUTO_DISMISS_MS);

    return () => window.clearTimeout(timer);
  }, [popup]);

  async function openNotification() {
    if (!popup) return;

    const target = popup.linkUrl;
    setPopup(null);

    if (popup.readAt === null) {
      try {
        await markRead({ id: popup.id });
        await queryClient.invalidateQueries({
          queryKey: getNotificationsControllerUnreadCountQueryKey(),
        });
      } catch {
        // Navigation below still works; the row stays unread.
      }
    }

    if (target) router.push(target);
  }

  if (!popup) return null;

  return (
    <div className="fixed inset-x-3 top-3 z-[1100] sm:inset-x-auto sm:top-4 sm:right-4 sm:w-96">
      <div className="relative rounded-lg border border-border bg-background shadow-xl">
        <button
          type="button"
          onClick={openNotification}
          className="flex w-full items-start gap-3 p-4 pr-10 text-left"
        >
          <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
            <LuBell size={16} aria-hidden="true" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-bold text-dark">
              {popup.title}
            </span>
            <span className="mt-0.5 line-clamp-2 block text-xs font-medium text-gray">
              {popup.message}
            </span>
          </span>
        </button>
        <button
          type="button"
          aria-label="Dismiss notification"
          onClick={() => setPopup(null)}
          className="absolute top-2 right-2 rounded-sm p-1 text-gray transition hover:bg-foreground hover:text-dark"
        >
          <LuX size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
