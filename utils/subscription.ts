import dayjs, { type Dayjs } from "dayjs";
import type { StatusBadgeProps } from "@/types/status-badge";

type BadgeVariant = NonNullable<StatusBadgeProps["variant"]>;

const subscriptionStatusMeta: Record<
  string,
  { label: string; variant: BadgeVariant }
> = {
  TRIAL: { label: "Trial", variant: "info" },
  ACTIVE: { label: "Active", variant: "success" },
  GRACE: { label: "Grace period", variant: "warning" },
  EXPIRED: { label: "Expired", variant: "danger" },
};

const requestStatusMeta: Record<
  string,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: "Pending", variant: "warning" },
  APPROVED: { label: "Approved", variant: "success" },
  REJECTED: { label: "Rejected", variant: "danger" },
};

export function subscriptionStatusLabel(status: string) {
  return subscriptionStatusMeta[status]?.label ?? status;
}

export function subscriptionStatusVariant(status: string): BadgeVariant {
  return subscriptionStatusMeta[status]?.variant ?? "neutral";
}

export function subscriptionRequestStatusLabel(status: string) {
  return requestStatusMeta[status]?.label ?? status;
}

export function subscriptionRequestStatusVariant(status: string): BadgeVariant {
  return requestStatusMeta[status]?.variant ?? "neutral";
}

export function calculateSubscriptionEndDate(
  startDate: Dayjs,
  billingCycle: string,
  customDays?: number,
): Dayjs {
  switch (billingCycle) {
    case "QUARTERLY":
      return startDate.add(3, "month");
    case "YEARLY":
      return startDate.add(1, "year");
    case "ONE_TIME":
      return startDate.add(10, "year");
    case "CUSTOM":
      return startDate.add(customDays ?? 0, "day");
    default:
      return startDate.add(1, "month");
  }
}