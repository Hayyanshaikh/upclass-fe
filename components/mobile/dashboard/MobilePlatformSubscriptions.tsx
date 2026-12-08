"use client";

import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import MobileSection from "@/components/mobile/ui/MobileSection";
import { useRolePermission } from "@/hooks/useRolePermission";
import type {
  PlatformExpiryAlertsDto,
  PlatformSubscriptionOverviewDto,
} from "@/app/api/schemas";

const overviewRows = [
  {
    key: "active",
    label: "Active",
    href: "/schools",
    dot: "bg-success",
    valueClass: "text-success",
  },
  {
    key: "pending",
    label: "Pending requests",
    href: "/subscription-requests",
    dot: "bg-secondary",
    valueClass: "text-warning",
  },
  {
    key: "expired",
    label: "Expired",
    href: "/schools",
    dot: "bg-danger",
    valueClass: "text-danger",
  },
  {
    key: "rejected",
    label: "Rejected requests",
    href: "/subscription-requests",
    dot: "bg-gray",
    valueClass: "text-gray",
  },
  {
    key: "expiringSoon",
    label: "Expiring soon",
    href: "/schools",
    dot: "bg-info",
    valueClass: "text-info",
  },
] as const;

const expiryBuckets = [
  { key: "in7Days", label: "Within 7 days", valueClass: "text-warning" },
  { key: "in15Days", label: "Within 15 days", valueClass: "text-info" },
  { key: "expired", label: "Already expired", valueClass: "text-danger" },
] as const;

function daysLabel(days: number) {
  if (days < 0) return `Expired ${Math.abs(days)}d ago`;
  if (days === 0) return "Expires today";
  return `${days}d left`;
}

export default function MobilePlatformSubscriptions({
  overview,
  alerts,
  isLoading,
}: {
  overview?: PlatformSubscriptionOverviewDto;
  alerts?: PlatformExpiryAlertsDto;
  isLoading: boolean;
}) {
  const { canView } = useRolePermission("subscriptions");

  if (!canView) return null;

  return (
    <>
      <MobileSection
        title="Subscription overview"
        hint={
          <Link
            href="/subscription-requests"
            className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Manage
            <LuChevronRight size={14} aria-hidden="true" />
          </Link>
        }
      >
        {isLoading ? (
          <p className="text-xs text-gray">Loading subscriptions…</p>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-2.5">
            {overviewRows.map((row) => (
              <li key={row.key}>
                <Link
                  href={row.href}
                  className="flex items-center gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                >
                  <span
                    aria-hidden="true"
                    className={`size-2 shrink-0 rounded-full ${row.dot}`}
                  />
                  <span className="min-w-0 flex-1 truncate text-xs font-semibold text-gray">
                    {row.label}
                  </span>
                  <span
                    className={`text-sm font-extrabold tabular-nums ${row.valueClass}`}
                  >
                    {(overview?.[row.key] ?? 0).toLocaleString("en-US")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </MobileSection>

      <MobileSection
        title="Expiry alerts"
        hint={
          <Link
            href="/schools"
            className="inline-flex items-center gap-0.5 text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            See all
            <LuChevronRight size={14} aria-hidden="true" />
          </Link>
        }
      >
        {isLoading ? (
          <p className="text-xs text-gray">Loading expiry alerts…</p>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-2">
              {expiryBuckets.map((bucket) => (
                <div
                  key={bucket.key}
                  className="rounded-md border border-border p-2 text-center"
                >
                  <p
                    className={`text-base font-extrabold tabular-nums ${bucket.valueClass}`}
                  >
                    {(alerts?.[bucket.key] ?? 0).toLocaleString("en-US")}
                  </p>
                  <p className="mt-0.5 text-[10px] leading-3 font-semibold text-gray">
                    {bucket.label}
                  </p>
                </div>
              ))}
            </div>

            {(alerts?.items.length ?? 0) === 0 ? (
              <p className="mt-3 text-xs text-gray">
                No subscriptions are expiring soon.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-border">
                {alerts?.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-center gap-2 py-2.5 first:pt-0 last:pb-0"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-bold text-dark">
                        {item.schoolName}
                      </p>
                      <p className="truncate text-[10px] text-gray">
                        {item.planName}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        item.daysRemaining < 0
                          ? "bg-danger/10 text-danger"
                          : item.daysRemaining <= 7
                            ? "bg-secondary/20 text-warning"
                            : "bg-info/10 text-info"
                      }`}
                    >
                      {daysLabel(item.daysRemaining)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </MobileSection>
    </>
  );
}
