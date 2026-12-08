"use client";

import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { PlatformExpiryAlertsDto } from "@/app/api/schemas";

const buckets = [
  {
    key: "in7Days",
    label: "Within 7 days",
    tone: "bg-secondary/20 text-warning",
  },
  {
    key: "in15Days",
    label: "Within 15 days",
    tone: "bg-info/10 text-info",
  },
  {
    key: "expired",
    label: "Already expired",
    tone: "bg-danger/10 text-danger",
  },
] as const;

function daysLabel(days: number) {
  if (days < 0) {
    return `Expired ${Math.abs(days)} ${Math.abs(days) === 1 ? "day" : "days"} ago`;
  }

  if (days === 0) return "Expires today";

  return `${days} ${days === 1 ? "day" : "days"} left`;
}

export default function PlatformExpiryAlertsCard({
  alerts,
  isLoading,
}: {
  alerts?: PlatformExpiryAlertsDto;
  isLoading: boolean;
}) {
  const { canView } = useRolePermission("subscriptions");

  if (!canView) return null;

  const items = alerts?.items ?? [];

  return (
    <SectionCard autoHeight>
      <div className="mb-4 flex items-center justify-between gap-4">
        <h2 className="text-base font-extrabold text-dark">
          Subscription expiry alerts
        </h2>
        <Link
          href="/schools"
          className="inline-flex items-center gap-0.5 text-sm font-semibold text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          See all
          <LuChevronRight size={16} aria-hidden="true" />
        </Link>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray">Loading expiry alerts…</p>
      ) : (
        <>
          <div className="grid grid-cols-3 gap-2">
            {buckets.map((bucket) => (
              <div
                key={bucket.key}
                className="rounded-md border border-border p-3 text-center"
              >
                <p
                  className={`mx-auto mb-1.5 inline-flex min-w-9 justify-center rounded-full px-2 py-0.5 text-sm font-extrabold tabular-nums ${bucket.tone}`}
                >
                  {(alerts?.[bucket.key] ?? 0).toLocaleString("en-US")}
                </p>
                <p className="text-xs leading-4 font-semibold text-gray">
                  {bucket.label}
                </p>
              </div>
            ))}
          </div>

          {items.length === 0 ? (
            <p className="mt-4 text-sm text-gray">
              No subscriptions are expiring soon.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {items.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-dark">
                      {item.schoolName}
                    </p>
                    <p className="truncate text-xs text-gray">
                      {item.planName}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-bold ${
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
    </SectionCard>
  );
}
