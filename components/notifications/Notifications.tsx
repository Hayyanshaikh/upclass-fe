"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pagination } from "antd";
import { useQueryClient } from "@tanstack/react-query";
import PageHeader from "@/components/shared/PageHeader";
import Button from "@/components/ui/Button";
import SectionCard from "@/components/ui/SectionCard";
import SegmentedControl from "@/components/ui/SegmentedControl";
import NotificationRow from "@/components/notifications/NotificationRow";
import {
  getNotificationsControllerUnreadCountQueryKey,
  useNotificationsControllerFindAll,
  useNotificationsControllerMarkAllRead,
  useNotificationsControllerMarkRead,
} from "@/app/api/endpoints";
import type { NotificationDto } from "@/app/api/schemas";

const PAGE_SIZE = 10;

type NotificationFilter = "ALL" | "UNREAD";

const filterOptions = [
  { label: "All", value: "ALL" as const },
  { label: "Unread", value: "UNREAD" as const },
];

export default function Notifications() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<NotificationFilter>("ALL");
  const [page, setPage] = useState(1);

  const query = useNotificationsControllerFindAll({
    limit: PAGE_SIZE,
    offset: (page - 1) * PAGE_SIZE,
    status: filter,
  });
  const { mutateAsync: markRead } = useNotificationsControllerMarkRead();
  const { mutateAsync: markAllRead, isPending: isMarkingAll } =
    useNotificationsControllerMarkAllRead();

  const notifications = query.data?.data ?? [];
  const total = query.data?.total ?? 0;
  const unreadCount = query.data?.unreadCount ?? 0;

  async function refresh() {
    await query.refetch();
    await queryClient.invalidateQueries({
      queryKey: getNotificationsControllerUnreadCountQueryKey(),
    });
  }

  async function handleSelect(notification: NotificationDto) {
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
      // The badge will retry on the next poll.
    }
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Updates about your leave requests and approvals."
        actions={
          <Button
            variant="secondary"
            loading={isMarkingAll}
            disabled={unreadCount === 0}
            onClick={handleMarkAll}
          >
            Mark all read
          </Button>
        }
      />

      <SectionCard autoHeight>
        <div className="flex flex-col gap-4">
          <SegmentedControl
            label="Filter notifications"
            value={filter}
            options={filterOptions}
            onChange={(value) => {
              setFilter(value);
              setPage(1);
            }}
          />

          {query.isPending ? (
            <div className="flex flex-col gap-2" aria-hidden="true">
              {[0, 1, 2, 3].map((item) => (
                <div
                  key={item}
                  className="h-16 animate-pulse rounded-lg border border-border bg-foreground"
                />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <p className="rounded-lg border border-border p-6 text-center text-sm text-gray">
              {filter === "UNREAD"
                ? "No unread notifications."
                : "No notifications yet."}
            </p>
          ) : (
            <div className="flex flex-col gap-2">
              {notifications.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  onSelect={handleSelect}
                />
              ))}
            </div>
          )}

          {total > PAGE_SIZE && (
            <div className="flex justify-end">
              <Pagination
                current={page}
                pageSize={PAGE_SIZE}
                total={total}
                showSizeChanger={false}
                onChange={setPage}
              />
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
