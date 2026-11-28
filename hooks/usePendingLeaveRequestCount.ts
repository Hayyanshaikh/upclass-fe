"use client";

import { useLeaveRequestsControllerFindAll } from "@/app/api/endpoints";
import { LeaveRequestsControllerFindAllStatus } from "@/app/api/schemas";
import { useRolePermission } from "@/hooks/useRolePermission";
import { useSchoolSubscription } from "@/hooks/useSchoolSubscription";

export const pendingLeaveRequestsQuery = {
  limit: 1,
  offset: 0,
  status: LeaveRequestsControllerFindAllStatus.PENDING,
} as const;

export function usePendingLeaveRequestCount() {
  const { canView } = useRolePermission("leave_requests");
  const { modules } = useSchoolSubscription();
  const hasModule = !modules || modules.includes("leave_requests");
  const allowed = canView && hasModule;

  const { data } = useLeaveRequestsControllerFindAll(pendingLeaveRequestsQuery, {
    query: { enabled: allowed },
  });

  return allowed ? (data?.total ?? 0) : 0;
}