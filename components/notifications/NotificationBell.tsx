"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfigProvider, Popover } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import { LuBell } from "react-icons/lu";
import Button from "@/components/ui/Button";
import NotificationRow from "@/components/notifications/NotificationRow";
import {
  getNotificationsControllerUnreadCountQueryKey,
  useNotificationsControllerFindAll,
  useNotificationsControllerMarkAllRead,
  useNotificationsControllerMarkRead,
} from "@/app/api/endpoints";
import type { NotificationDto } from "@/app/api/schemas";
import { useNotificationUnreadCount } from "@/hooks/useNotificationUnreadCount";
import { usePushNotifications } from "@/hooks/usePushNotifications";

export default function NotificationBell() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const unreadCount = useNotificationUnreadCount();
  const { status: pushStatus, isEnabling: isEnablingPush, enablePush } =
    usePushNotifications();

  const listQuery = useNotificationsControllerFindAll(
    { limit: 6, offset: 0 },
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
      // Keep the dropdown open; the badge will retry on the next poll.
    }
  }

  const content = (
    <div className="w-80 max-w-[80vw]">
      <div className="flex items-center justify-between gap-2 pb-2">
        <p className="text-sm font-bold text-dark">Notifications</p>
        {unreadCount > 0 && (
          <Button
            variant="link"
            className="text-xs!"
            loading={isMarkingAll}
            onClick={handleMarkAll}
          >
            Mark all read
          </Button>
        )}
      </div>

      {pushStatus === "disabled" && (
        <div className="pb-2">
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
        <p className="rounded-lg border border-border p-4 text-center text-xs text-gray">
          You&apos;re all caught up.
        </p>
      ) : (
        <div className="flex max-h-80 flex-col gap-2 overflow-y-auto">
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
        className="mt-3 min-h-9! text-sm font-semibold"
        onClick={() => {
          setOpen(false);
          router.push("/notifications");
        }}
      >
        View all
      </Button>
    </div>
  );

  return (
    <ConfigProvider
      theme={{
        components: {
          Popover: { colorBgElevated: "#ffffff", colorText: "#12261f" },
        },
      }}
      popover={{
        classNames: {
          root: "filter-none!",
          container:
            "shadow-xl bg-background! text-dark! font-medium p-3! rounded-md!",
        },
      }}
    >
      <Popover
        trigger="click"
        placement="bottomLeft"
        arrow={false}
        open={open}
        onOpenChange={setOpen}
        content={content}
      >
        <span className="inline-flex shrink-0">
          <Button
            variant="text"
            className="relative size-9! shrink-0 rounded-sm! p-0! text-light! transition hover:bg-white/10! hover:text-white!"
          >
            <LuBell size={18} aria-hidden="true" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-secondary text-[10px] font-bold text-dark">
                {unreadCount > 9 ? "9+" : unreadCount}
              </span>
            )}
            <span className="sr-only">Notifications</span>
          </Button>
        </span>
      </Popover>
    </ConfigProvider>
  );
}
