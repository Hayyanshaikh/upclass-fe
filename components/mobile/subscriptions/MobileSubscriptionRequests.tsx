"use client";

import { useEffect, useState } from "react";
import dayjs from "dayjs";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileReviewSubscriptionRequestSheet from "@/components/mobile/subscriptions/MobileReviewSubscriptionRequestSheet";
import MobileList from "@/components/mobile/ui/MobileList";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { useSubscriptionsControllerListRequests } from "@/app/api/endpoints";
import type {
  SubscriptionRequestDataDto,
  SubscriptionsControllerListRequestsParams,
} from "@/app/api/schemas";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useTable } from "@/hooks/useTable";
import {
  subscriptionRequestStatusLabel,
  subscriptionRequestStatusVariant,
} from "@/utils/subscription";
import type { ReviewAction } from "@/types/subscription";

type Feedback = {
  tone: "success" | "error";
  message: string;
};

type RequestFilters = {
  status?: string;
};

const statusOptions = [
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

const startAsLabel = (value: string) =>
  value === "TRIAL" ? "Trial" : "Active";

function mergeRows(
  current: SubscriptionRequestDataDto[],
  incoming: SubscriptionRequestDataDto[],
) {
  const seen = new Set(current.map((request) => request.id));
  return [...current, ...incoming.filter((request) => !seen.has(request.id))];
}

function RequestCardBody({ request }: { request: SubscriptionRequestDataDto }) {
  return (
    <div className="min-w-0 flex-1">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-sm font-semibold text-dark">
          {request.schoolName}
        </p>
        <StatusBadge variant={subscriptionRequestStatusVariant(request.status)}>
          {subscriptionRequestStatusLabel(request.status)}
        </StatusBadge>
      </div>
      <p className="mt-0.5 truncate text-xs text-gray">
        {request.planName} · {startAsLabel(request.startAs)} start
      </p>
      <p className="mt-0.5 truncate text-xs text-gray">
        {request.requestedByName ?? "—"} ·{" "}
        {dayjs(request.createdAt).format(DISPLAY_DATE)}
      </p>
      {request.reviewedByName && (
        <p className="mt-0.5 truncate text-xs text-gray">
          Reviewed by {request.reviewedByName}
          {request.reviewedAt
            ? ` · ${dayjs(request.reviewedAt).format(DISPLAY_DATE)}`
            : ""}
        </p>
      )}
      {request.note && (
        <p className="mt-1 text-xs leading-5 text-gray">Note: {request.note}</p>
      )}
      {request.reviewNote && (
        <p className="mt-0.5 text-xs leading-5 text-gray">
          Response: {request.reviewNote}
        </p>
      )}
    </div>
  );
}

export default function MobileSubscriptionRequests() {
  const { canEdit } = useRolePermission("subscriptions");

  const [rows, setRows] = useState<SubscriptionRequestDataDto[]>([]);
  const [selected, setSelected] = useState<SubscriptionRequestDataDto | null>(
    null,
  );
  const [reviewAction, setReviewAction] = useState<ReviewAction>("approve");
  const [feedback, setFeedback] = useState<Feedback | null>(null);

  const {
    page,
    pageSize,
    offset,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<RequestFilters>({
    pageSize: 10,
    debounceMs: 400,
    initialFilters: { status: "PENDING" },
  });

  const { data, isFetching, isError, refetch } =
    useSubscriptionsControllerListRequests({
      limit: pageSize,
      offset,
      searchKey: search || undefined,
      status:
        filters.status as SubscriptionsControllerListRequestsParams["status"],
    });

  const responseData = data?.data;
  const total = data?.total ?? 0;
  const lastPage = Math.max(1, Math.ceil(total / pageSize));

  useEffect(() => {
    if (!responseData) return;
    setRows((previous) =>
      page === 1 ? responseData : mergeRows(previous, responseData),
    );
  }, [responseData, page]);

  function refreshFromFirstPage() {
    if (page > 1) {
      setPage(1);
      return;
    }
    void refetch();
  }

  function openReview(
    request: SubscriptionRequestDataDto,
    action: ReviewAction,
  ) {
    setReviewAction(action);
    setSelected(request);
  }

  function handleReviewed(message: string) {
    setSelected(null);
    setFeedback({ tone: "success", message });
    refreshFromFirstPage();
  }

  return (
    <div className="flex flex-col gap-4 pb-4">
      <h1 className="text-lg font-bold text-dark">Subscription requests</h1>

      <MobileList
        items={rows}
        rowKey={(request) => request.id}
        renderItem={(request) => (
          <div className="rounded-lg border border-border bg-background p-4">
            <RequestCardBody request={request} />
            {canEdit && request.status === "PENDING" && (
              <div className="mt-3 flex gap-2">
                <Button
                  className="h-9! flex-1 text-xs! font-semibold!"
                  onClick={() => openReview(request, "approve")}
                >
                  Approve
                </Button>
                <Button
                  variant="secondary"
                  danger
                  className="h-9! flex-1 text-xs! font-semibold!"
                  onClick={() => openReview(request, "reject")}
                >
                  Reject
                </Button>
              </div>
            )}
          </div>
        )}
        search={{
          placeholder: "Search by school name",
          onChange: setSearch,
        }}
        filters={{
          fields: [
            {
              name: "status",
              label: "Status",
              placeholder: "Any status",
              options: statusOptions,
            },
          ],
          values: filters,
          onApply: setFilters,
        }}
        loading={isFetching && rows.length === 0 && !isError}
        loadingMore={isFetching && rows.length > 0}
        error={isError && rows.length === 0}
        onRetry={() => void refetch()}
        hasMore={page < lastPage && rows.length > 0}
        onLoadMore={() => setPage(page + 1)}
        emptyText="No subscription requests found."
      />

      <MobileReviewSubscriptionRequestSheet
        open={selected !== null}
        request={selected}
        action={reviewAction}
        onClose={() => setSelected(null)}
        onReviewed={handleReviewed}
      />

      <MobileFeedbackDialog
        open={feedback !== null}
        tone={feedback?.tone ?? "success"}
        message={feedback?.message ?? ""}
        onClose={() => setFeedback(null)}
      />
    </div>
  );
}
