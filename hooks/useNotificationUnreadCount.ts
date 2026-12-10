"use client";

import { useNotificationsControllerUnreadCount } from "@/app/api/endpoints";

export function useNotificationUnreadCount() {
  const { data } = useNotificationsControllerUnreadCount({
    query: {
      refetchInterval: 30_000,
      // Background tabs throttle timers, so refresh as soon as the user
      // returns to the app; otherwise the badge stays stale until the next tick.
      refetchOnWindowFocus: true,
    },
  });

  return data?.data.count ?? 0;
}
