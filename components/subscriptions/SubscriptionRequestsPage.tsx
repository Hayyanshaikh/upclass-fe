"use client";

import { useState } from "react";
import dayjs from "dayjs";
import type { TableColumnsType } from "antd";
import { LuCheck, LuX } from "react-icons/lu";
import ActionButtons from "@/components/shared/ActionButtons";
import PageHeader from "@/components/shared/PageHeader";
import SuccessDialog from "@/components/shared/SuccessDialog";
import Button from "@/components/ui/Button";
import StatusBadge from "@/components/ui/StatusBadge";
import Table from "@/components/ui/Table";
import SubscriptionRequestReviewDialog from "@/components/subscriptions/SubscriptionRequestReviewDialog";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { useTable } from "@/hooks/useTable";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useSubscriptionsControllerListRequests } from "@/app/api/endpoints";
import {
  subscriptionRequestStatusLabel,
  subscriptionRequestStatusVariant,
} from "@/utils/subscription";
import type {
  SubscriptionRequestDataDto,
  SubscriptionsControllerListRequestsParams,
} from "@/app/api/schemas";
import type { FilterField, TableSearch } from "@/types/table-toolbar";
import type { ReviewAction } from "@/types/subscription";

export default function SubscriptionRequestsPage() {
  const [reviewRequest, setReviewRequest] =
    useState<SubscriptionRequestDataDto | null>(null);
  const [reviewAction, setReviewAction] = useState<ReviewAction>("approve");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const { canEdit } = useRolePermission("subscriptions");

  const {
    page,
    pageSize,
    offset,
    search,
    filters,
    setPage,
    setSearch,
    setFilters,
  } = useTable<{ status?: string }>({
    pageSize: 10,
    debounceMs: 400,
    initialFilters: { status: "PENDING" },
  });

  const { data: response, isFetching, error, refetch } =
    useSubscriptionsControllerListRequests({
      limit: pageSize,
      offset,
      searchKey: search,
      status: filters.status as SubscriptionsControllerListRequestsParams["status"],
    });

  const requests = response?.data ?? [];
  const total = response?.total ?? 0;

  function openReview(
    request: SubscriptionRequestDataDto,
    action: ReviewAction,
  ) {
    setReviewAction(action);
    setReviewRequest(request);
  }

  const columns: TableColumnsType<SubscriptionRequestDataDto> = [
    {
      title: "School",
      dataIndex: "schoolName",
      render: (schoolName: string) => (
        <span className="font-bold text-dark">{schoolName}</span>
      ),
    },
    {
      title: "Requested plan",
      dataIndex: "planName",
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status: string) => (
        <StatusBadge variant={subscriptionRequestStatusVariant(status)}>
          {subscriptionRequestStatusLabel(status)}
        </StatusBadge>
      ),
    },
    {
      title: "Requested by",
      dataIndex: "requestedByName",
      render: (name: string | null) => (
        <span className={name ? "" : "text-gray"}>{name ?? "—"}</span>
      ),
    },
    {
      title: "Requested on",
      dataIndex: "createdAt",
      render: (createdAt: string) =>
        createdAt ? dayjs(createdAt).format(DISPLAY_DATE) : "—",
    },
    {
      title: "Reviewed by",
      dataIndex: "reviewedByName",
      render: (name: string | null, request) => {
        if (!name) {
          return <span className="text-gray">—</span>;
        }

        return (
          <div>
            <p>{name}</p>
            <p className="text-xs text-gray">
              {request.reviewedAt
                ? dayjs(request.reviewedAt).format(DISPLAY_DATE)
                : ""}
            </p>
          </div>
        );
      },
    },
    {
      title: "Actions",
      key: "actions",
      hidden: !canEdit,
      width: 120,
      render: (_, request) =>
        request.status === "PENDING" ? (
          <ActionButtons
            name={request.schoolName}
            actions={[
              {
                label: "Approve request",
                icon: LuCheck,
                success: true,
                onClick: () => openReview(request, "approve"),
              },
              {
                label: "Reject request",
                icon: LuX,
                danger: true,
                onClick: () => openReview(request, "reject"),
              },
            ]}
          />
        ) : (
          <span className="text-gray">—</span>
        ),
    },
  ];

  const filterFields: FilterField[] = [
    {
      name: "status",
      label: "Status",
      placeholder: "Any status",
      options: [
        { label: "Pending", value: "PENDING" },
        { label: "Approved", value: "APPROVED" },
        { label: "Rejected", value: "REJECTED" },
      ],
    },
  ];

  const tableSearch: TableSearch = {
    placeholder: "Search by school name",
    onChange: setSearch,
  };

  const beforeTable = error ? (
    <div
      role="alert"
      className="flex items-center gap-3 rounded-md border border-danger bg-danger/10 px-4 py-3 text-sm text-danger"
    >
      <span>Unable to load subscription requests.</span>
      <Button variant="link" onClick={() => void refetch()}>
        Retry
      </Button>
    </div>
  ) : undefined;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0">
        <PageHeader title="Subscription requests" />
      </div>
      <Table
        columns={columns}
        data={requests}
        total={total}
        rowKey="id"
        pageSize={pageSize}
        current={page}
        onPageChange={setPage}
        loading={isFetching}
        beforeTable={beforeTable}
        search={tableSearch}
        filterFields={filterFields}
        filterValues={filters}
        onFilterValuesChange={setFilters}
        scrollX={1100}
        className="min-h-0"
      />
      <SubscriptionRequestReviewDialog
        request={reviewRequest}
        action={reviewAction}
        onClose={() => setReviewRequest(null)}
        onReviewed={(message) => {
          setReviewRequest(null);
          setSuccessMessage(message);
          void refetch();
        }}
      />
      <SuccessDialog
        open={successMessage !== null}
        message={successMessage ?? ""}
        onClose={() => setSuccessMessage(null)}
      />
    </div>
  );
}