"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import Button from "@/components/ui/Button";
import SegmentedControl from "@/components/ui/SegmentedControl";
import MobileList from "@/components/mobile/ui/MobileList";
import NotificationRow from "@/components/notifications/NotificationRow";
import {
  getNotificationsControllerUnreadCountQueryKey,
  useNotificationsControllerFindAll,
  useNotificationsControllerMarkAllRead,
  useNotificationsControllerMarkRead,
} from "@/app/api/endpoints";
import type { NotificationDto } from "@/app/api/schemas";

const PAGE_SIZE = 20;

type NotificationFilter = "ALL" | "UNREAD";

const filterOptions = [
  { label: "All", value: "ALL" as const },
  { label: "Unread", value: "UNREAD" as const },
];

function mergeRows(current: NotificationDto[], incoming: NotificationDto[]) {
  const seen = new Set(current.map((notification) => notification.id));
  const merged = [...current];

  for (const notification of incoming) {
    const index = merged.findIndex((item) => item.id === notification.id);

    if (index === -1) merged.push(notification);
    else merged[index] = notification;
  }

  return merged;
}

export default function MobileNotifications() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<NotificationFilter>("ALL");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<NotificationDto[]>([]);

  const query = useNotificationsControllerFindAll({
    limit: PAGE_SIZE,
    offset: page * PAGE_SIZE,
    status: filter,
  });
  const { mutateAsync: markRead } = useNotificationsControllerMarkRead();
  const { mutateAsync: markAllRead, isPending: isMarkingAll } =
    useNotificationsControllerMarkAllRead();

  const { data, isFetching, isError, refetch } = query;
  const lastPage = data ? Math.ceil(data.total / PAGE_SIZE) - 1 : 0;
  const unreadCount = data?.unreadCount ?? 0;

  useEffect(() => {
    if (!data) return;

    setRows((current) =>
      page === 0 ? data.data : mergeRows(current, data.data),
    );
  }, [data, page]);

  function changeFilter(next: NotificationFilter) {
    setFilter(next);
    setPage(0);
    setRows([]);
  }

  async function refresh() {
    await refetch();
    await queryClient.invalidateQueries({
      queryKey: getNotificationsControllerUnreadCountQueryKey(),
    });
  }

  async function handleSelect(notification: NotificationDto) {
    if (notification.readAt === null) {
      try {
        await markRead({ id: notification.id });
        setRows((current) =>
          current.map((item) =>
            item.id === notification.id
              ? { ...item, readAt: new Date().toISOString() }
              : item,
          ),
        );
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
      setRows((current) =>
        current.map((item) => ({
          ...item,
          readAt: item.readAt ?? new Date().toISOString(),
        })),
      );
      await refresh();
    } catch {
      // The badge will retry on the next poll.
    }
  }

  return (
    <div className="flex flex-col gap-4 pb-20">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-lg font-bold text-dark">Notifications</h1>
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

      <SegmentedControl
        label="Filter notifications"
        value={filter}
        options={filterOptions}
        onChange={changeFilter}
      />

      <MobileList
        items={rows}
        rowKey={(notification) => notification.id}
        renderItem={(notification) => (
          <NotificationRow
            notification={notification}
            onSelect={handleSelect}
          />
        )}
        loading={isFetching && rows.length === 0 && !isError}
        loadingMore={isFetching && rows.length > 0}
        error={isError && rows.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && rows.length > 0}
        onLoadMore={() => setPage(page + 1)}
        emptyText={
          filter === "UNREAD"
            ? "No unread notifications."
            : "No notifications yet."
        }
      />
    </div>
  );
}
