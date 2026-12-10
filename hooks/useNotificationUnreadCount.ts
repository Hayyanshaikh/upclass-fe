"use client";

import { useNotificationsControllerUnreadCount } from "@/app/api/endpoints";

export function useNotificationUnreadCount() {
  const { data } = useNotificationsControllerUnreadCount({
    query: { refetchInterval: 60_000 },
  });

  return data?.data.count ?? 0;
}
