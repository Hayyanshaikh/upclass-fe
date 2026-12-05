"use client";

import Link from "next/link";
import dayjs from "dayjs";
import { LuChevronRight, LuInbox } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { useSubscriptionsControllerListRequests } from "@/app/api/endpoints";
import {
  subscriptionRequestStatusLabel,
  subscriptionRequestStatusVariant,
} from "@/utils/subscription";

const requestTones: Record<string, string> = {
  PENDING: "bg-secondary/20 text-warning",
  APPROVED: "bg-success/10 text-success",
  REJECTED: "bg-danger/10 text-danger",
};

export default function PlatformRecentRequests() {
  const { data, isLoading, isError, refetch } =
    useSubscriptionsControllerListRequests({ limit: 4, offset: 0 });

  const requests = data?.data ?? [];

  return (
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
                className={`flex size-10 shrink-0 items-center justify-center rounded-md ${requestTones[request.status] ?? "bg-gray/10 text-gray"}`}
              >
                <LuInbox size={18} />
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

              <StatusBadge
                variant={subscriptionRequestStatusVariant(request.status)}
              >
                {subscriptionRequestStatusLabel(request.status)}
              </StatusBadge>
            </li>
          ))}
        </ul>
      )}
    </MobileSection>
  );
}
