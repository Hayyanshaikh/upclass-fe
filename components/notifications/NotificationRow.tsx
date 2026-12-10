"use client";

import type { NotificationDto } from "@/app/api/schemas";
import { notificationTimeLabel } from "@/lib/notifications";

type NotificationRowProps = {
  notification: NotificationDto;
  onSelect: (notification: NotificationDto) => void;
};

export default function NotificationRow({
  notification,
  onSelect,
}: NotificationRowProps) {
  const unread = notification.readAt === null;

  return (
    <button
      type="button"
      onClick={() => onSelect(notification)}
      className={`flex w-full items-start gap-3 rounded-lg border p-3 text-left transition hover:bg-action-hover ${
        unread
          ? "border-primary/25 bg-primary/5"
          : "border-border bg-background"
      }`}
    >
      <span
        className={`mt-1.5 size-2 shrink-0 rounded-full ${
          unread ? "bg-primary" : "bg-transparent"
        }`}
        aria-hidden="true"
      />
      <span className="min-w-0 flex-1">
        <span className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold text-dark">
            {notification.title}
          </span>
          <span className="shrink-0 text-[11px] text-gray">
            {notificationTimeLabel(notification.createdAt)}
          </span>
        </span>
        <span className="mt-0.5 block text-xs leading-5 text-gray">
          {notification.message}
        </span>
      </span>
    </button>
  );
}
