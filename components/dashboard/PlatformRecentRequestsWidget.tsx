"use client";

import { useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { LuCheck, LuChevronRight, LuX } from "react-icons/lu";
import ActionButtons from "@/components/shared/ActionButtons";
import SuccessDialog from "@/components/shared/SuccessDialog";
import SectionCard from "@/components/ui/SectionCard";
import StatusBadge from "@/components/ui/StatusBadge";
import SubscriptionRequestReviewDialog from "@/components/subscriptions/SubscriptionRequestReviewDialog";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { useSubscriptionsControllerListRequests } from "@/app/api/endpoints";
import {
  subscriptionRequestStatusLabel,
  subscriptionRequestStatusVariant,
} from "@/utils/subscription";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { SubscriptionRequestDataDto } from "@/app/api/schemas";
import type { ReviewAction } from "@/types/subscription";

export default function PlatformRecentRequestsWidget({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  const { canView, canEdit } = useRolePermission("subscriptions");
  const { data, isLoading, isError, refetch } =
    useSubscriptionsControllerListRequests(
      { limit: 5, offset: 0 },
      { query: { enabled: canView } },
    );
  const [reviewRequest, setReviewRequest] =
    useState<SubscriptionRequestDataDto | null>(null);
  const [reviewAction, setReviewAction] = useState<ReviewAction>("approve");
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  if (!canView) return null;

  const requests = data?.data ?? [];

  function openReview(request: SubscriptionRequestDataDto, action: ReviewAction) {
    setReviewAction(action);
    setReviewRequest(request);
  }

  return (
    <>
      <SectionCard autoHeight>
        <div className="mb-4 flex items-center justify-between gap-4">
          <h2 className="text-base font-extrabold text-dark">
            Recent subscription requests
          </h2>
          <Link
            href="/subscription-requests"
            className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            See all
            <LuChevronRight size={16} aria-hidden="true" />
          </Link>
        </div>

        {isLoading ? (
          <p className="text-sm text-gray">Loading requests…</p>
        ) : isError ? (
          <div className="flex items-center gap-2 text-sm text-danger">
            <span>Unable to load subscription requests.</span>
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void refetch()}
            >
              Retry
            </button>
          </div>
        ) : requests.length === 0 ? (
          <p className="text-sm text-gray">No subscription requests yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border text-xs font-semibold tracking-wide uppercase text-gray">
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    School
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Plan
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Requested
                  </th>
                  <th scope="col" className="py-2 pr-4 font-semibold">
                    Status
                  </th>
                  <th scope="col" className="py-2 text-right font-semibold">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {requests.map((request) => (
                  <tr key={request.id} className="align-middle">
                    <td className="py-3 pr-4 font-bold text-dark">
                      {request.schoolName}
                    </td>
                    <td className="py-3 pr-4 text-gray">{request.planName}</td>
                    <td className="py-3 pr-4 text-gray">
                      {dayjs(request.createdAt).format(DISPLAY_DATE)}
                    </td>
                    <td className="py-3 pr-4">
                      <StatusBadge
                        variant={subscriptionRequestStatusVariant(
                          request.status,
                        )}
                      >
                        {subscriptionRequestStatusLabel(request.status)}
                      </StatusBadge>
                    </td>
                    <td className="py-3">
                      <div className="flex justify-end">
                        {request.status === "PENDING" && canEdit ? (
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
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </SectionCard>

      <SubscriptionRequestReviewDialog
        request={reviewRequest}
        action={reviewAction}
        onClose={() => setReviewRequest(null)}
        onReviewed={(message) => {
          setReviewRequest(null);
          setSuccessMessage(message);
          void refetch();
          onChanged?.();
        }}
      />
      <SuccessDialog
        open={successMessage !== null}
        message={successMessage ?? ""}
        onClose={() => setSuccessMessage(null)}
      />
    </>
  );
}
