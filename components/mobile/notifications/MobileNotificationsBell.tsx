"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { LuBell } from "react-icons/lu";
import Button from "@/components/ui/Button";
import NotificationRow from "@/components/notifications/NotificationRow";
import IconButton from "@/components/mobile/ui/MobileIconButton";
import MobileSheet from "@/components/mobile/ui/MobileSheet";
import {
  getNotificationsControllerUnreadCountQueryKey,
  useNotificationsControllerFindAll,
  useNotificationsControllerMarkAllRead,
  useNotificationsControllerMarkRead,
} from "@/app/api/endpoints";
import type { NotificationDto } from "@/app/api/schemas";
import { useNotificationUnreadCount } from "@/hooks/useNotificationUnreadCount";
import { usePushNotifications } from "@/hooks/usePushNotifications";

export default function MobileNotificationsBell() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const unreadCount = useNotificationUnreadCount();
  const { status: pushStatus, isEnabling: isEnablingPush, enablePush } =
    usePushNotifications();

  const listQuery = useNotificationsControllerFindAll(
    { limit: 20, offset: 0 },
    { query: { enabled: open } },
  );
  const { mutateAsync: markRead } = useNotificationsControllerMarkRead();
  const { mutateAsync: markAllRead, isPending: isMarkingAll } =
    useNotificationsControllerMarkAllRead();

  const notifications = listQuery.data?.data ?? [];

  useEffect(() => {
    if (!open) return;

    void queryClient.invalidateQueries({
      queryKey: getNotificationsControllerUnreadCountQueryKey(),
    });
  }, [open, queryClient]);

  async function refresh() {
    await listQuery.refetch();
    await queryClient.invalidateQueries({
      queryKey: getNotificationsControllerUnreadCountQueryKey(),
    });
  }

  async function handleSelect(notification: NotificationDto) {
    setOpen(false);

    if (notification.readAt === null) {
      try {
        await markRead({ id: notification.id });
        await refresh();
      } catch {
        // Navigation below still works; the row stays unread.
      }
    }

    if (notification.linkUrl) router.push(notification.linkUrl);
  }

  async function handleMarkAll() {
    try {
      await markAllRead();
      await refresh();
    } catch {
      // Keep the sheet open; the badge will retry on the next poll.
    }
  }

  return (
    <>
      <IconButton
        label="Notifications"
        className="relative"
        onClick={() => setOpen(true)}
      >
        <LuBell size={20} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="absolute top-1.5 right-1.5 flex size-4 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-dark">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </IconButton>

      <MobileSheet
        open={open}
        onClose={() => setOpen(false)}
        title="Notifications"
      >
        <div className="flex min-h-0 flex-1 flex-col gap-3">
          {unreadCount > 0 && (
            <div className="flex justify-end">
              <Button
                variant="link"
                className="text-xs!"
                loading={isMarkingAll}
                onClick={handleMarkAll}
              >
                Mark all read
              </Button>
            </div>
          )}

          {pushStatus === "disabled" && (
            <div className="flex justify-start">
              <Button
                variant="link"
                className="text-xs!"
                loading={isEnablingPush}
                onClick={enablePush}
              >
                Enable push notifications
              </Button>
            </div>
          )}

          {listQuery.isPending ? (
            <div className="flex flex-col gap-2" aria-hidden="true">
              {[0, 1, 2].map((item) => (
                <div
                  key={item}
                  className="h-14 animate-pulse rounded-lg bg-foreground"
                />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <p className="rounded-lg border border-border p-4 text-center text-sm text-gray">
              You&apos;re all caught up.
            </p>
          ) : (
            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto">
              {notifications.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  onSelect={handleSelect}
                />
              ))}
            </div>
          )}

          <Button
            variant="secondary"
            fullWidth
            className="min-h-11! font-semibold"
            onClick={() => {
              setOpen(false);
              router.push("/notifications");
            }}
          >
            View all notifications
          </Button>
        </div>
      </MobileSheet>
    </>
  );
}
