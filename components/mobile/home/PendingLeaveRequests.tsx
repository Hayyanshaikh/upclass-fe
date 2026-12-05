"use client";

import Link from "next/link";
import dayjs from "dayjs";
import { LuCalendarClock, LuChevronRight } from "react-icons/lu";
import StatusBadge from "@/components/ui/StatusBadge";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { DISPLAY_DATE } from "@/constants/date-formats";
import { useLeaveRequestsControllerFindAll } from "@/app/api/endpoints";
import type { LeaveRequestTeacherDto } from "@/app/api/schemas";
import { useRolePermission } from "@/hooks/useRolePermission";

function teacherName(teacher?: LeaveRequestTeacherDto | null) {
  if (!teacher) return "Teacher";

  return [teacher.firstName, teacher.lastName].filter(Boolean).join(" ");
}

export default function PendingLeaveRequests() {
  const { canView } = useRolePermission("leave_requests");
  const { data, isLoading, isError, refetch } =
    useLeaveRequestsControllerFindAll(
      { status: "PENDING", limit: 4 },
      { query: { enabled: canView } },
    );

  if (!canView) return null;

  const requests = data?.data ?? [];

  return (
    <MobileSection
      title="Pending leaves"
      hint={
        <Link
          href="/leave-requests"
          className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          See all
          <LuChevronRight size={14} aria-hidden="true" />
        </Link>
      }
    >
      {isLoading ? (
        <p className="text-xs text-gray">Loading leave requests…</p>
      ) : isError ? (
        <div className="flex items-center gap-2 text-xs text-danger">
          <span>Unable to load leave requests.</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      ) : requests.length === 0 ? (
        <p className="text-xs text-gray">No pending leave requests.</p>
      ) : (
        <ul className="divide-y divide-border">
          {requests.map((request) => (
            <li
              key={request.id}
              className="flex items-center gap-3 py-3 first:pt-0 last:pb-0"
            >
              <span
                aria-hidden="true"
                className="flex size-10 shrink-0 items-center justify-center rounded-md bg-secondary/20 text-warning"
              >
                <LuCalendarClock size={18} />
              </span>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-dark">
                  {teacherName(request.teacher)}
                </p>
                <p className="mt-0.5 truncate text-xs text-gray">
                  {request.leavePolicy?.name ?? "Leave"} ·{" "}
                  {dayjs(request.fromDate).format(DISPLAY_DATE)}
                  {request.totalDays > 1
                    ? ` → ${dayjs(request.toDate).format(DISPLAY_DATE)}`
                    : ""}
                </p>
              </div>

              <StatusBadge variant="warning">Pending</StatusBadge>
            </li>
          ))}
        </ul>
      )}
    </MobileSection>
  );
}
