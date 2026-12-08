"use client";

import { useState } from "react";
import Link from "next/link";
import dayjs from "dayjs";
import { LuCheck, LuChevronRight, LuInbox, LuX } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileSection from "@/components/mobile/ui/MobileSection";
import MobileFeedbackDialog from "@/components/mobile/dialogs/MobileFeedbackDialog";
import MobileReviewSubscriptionRequestSheet from "@/components/mobile/subscriptions/MobileReviewSubscriptionRequestSheet";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { useSubscriptionsControllerListRequests } from "@/app/api/endpoints";
import {
  subscriptionRequestStatusLabel,
  subscriptionRequestStatusVariant,
} from "@/utils/subscription";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { SubscriptionRequestDataDto } from "@/app/api/schemas";
import type { ReviewAction } from "@/types/subscription";

type ReviewState = {
  request: SubscriptionRequestDataDto;
  action: ReviewAction;
} | null;

export default function MobilePlatformRecentRequests({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  const { canView, canEdit } = useRolePermission("subscriptions");
  const { data, isLoading, isError, refetch } =
    useSubscriptionsControllerListRequests(
      { limit: 4, offset: 0 },
      { query: { enabled: canView } },
    );
  const [review, setReview] = useState<ReviewState>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!canView) return null;

  const requests = data?.data ?? [];

  return (
    <>
      <MobileSection
        title="Recent requests"
        hint={
          <Link
            href="/subscription-requests"
            className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            See all
            <LuChevronRight size={14} aria-hidden="true" />
          </Link>
        }
      >
        {isLoading ? (
          <p className="text-xs text-gray">Loading requests…</p>
        ) : isError ? (
          <div className="flex items-center gap-2 text-xs text-danger">
            <span>Unable to load requests.</span>
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void refetch()}
            >
              Retry
            </button>
          </div>
        ) : requests.length === 0 ? (
          <p className="text-xs text-gray">No subscription requests yet.</p>
        ) : (
          <ul className="divide-y divide-border">
            {requests.map((request) => (
              <li
                key={request.id}
                className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
              >
                <span
                  aria-hidden="true"
                  className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary"
                >
                  <LuInbox size={16} />
                </span>

                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-dark">
                    {request.schoolName}
                  </p>
                  <p className="mt-0.5 truncate text-xs text-gray">
                    {request.planName} ·{" "}
                    {dayjs(request.createdAt).format(DISPLAY_DATE)}
                  </p>
                </div>

                {request.status === "PENDING" && canEdit ? (
                  <div className="flex shrink-0 items-center gap-1.5">
                    <button
                      type="button"
                      aria-label={`Approve ${request.schoolName}`}
                      className="flex size-8 items-center justify-center rounded-md bg-success/10 text-success focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-success"
                      onClick={() => setReview({ request, action: "approve" })}
                    >
                      <LuCheck size={16} aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Reject ${request.schoolName}`}
                      className="flex size-8 items-center justify-center rounded-md bg-danger/10 text-danger focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
                      onClick={() => setReview({ request, action: "reject" })}
                    >
                      <LuX size={16} aria-hidden="true" />
                    </button>
                  </div>
                ) : (
                  <StatusBadge
                    variant={subscriptionRequestStatusVariant(request.status)}
                  >
                    {subscriptionRequestStatusLabel(request.status)}
                  </StatusBadge>
                )}
              </li>
            ))}
          </ul>
        )}
      </MobileSection>

      <MobileReviewSubscriptionRequestSheet
        open={review !== null}
        request={review?.request ?? null}
        action={review?.action ?? "approve"}
        onClose={() => setReview(null)}
        onReviewed={(message) => {
          setReview(null);
          setFeedback(message);
          void refetch();
          onChanged?.();
        }}
      />
      <MobileFeedbackDialog
        open={feedback !== null}
        tone="success"
        message={feedback ?? ""}
        onClose={() => setFeedback(null)}
      />
    </>
  );
}
