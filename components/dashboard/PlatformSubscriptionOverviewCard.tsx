"use client";

import Link from "next/link";
import { LuChevronRight } from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { PlatformSubscriptionOverviewDto } from "@/app/api/schemas";

const rows = [
  {
    key: "active",
    label: "Active",
    href: "/schools",
    dot: "bg-success",
    badge: "bg-success/10 text-success",
  },
  {
    key: "pending",
    label: "Pending requests",
    href: "/subscription-requests",
    dot: "bg-secondary",
    badge: "bg-secondary/20 text-warning",
  },
  {
    key: "expired",
    label: "Expired",
    href: "/schools",
    dot: "bg-danger",
    badge: "bg-danger/10 text-danger",
  },
  {
    key: "rejected",
    label: "Rejected requests",
    href: "/subscription-requests",
    dot: "bg-gray",
    badge: "bg-gray/10 text-gray",
  },
  {
    key: "expiringSoon",
    label: "Expiring soon",
    href: "/schools",
    dot: "bg-info",
    badge: "bg-info/10 text-info",
  },
] as const;

export default function PlatformSubscriptionOverviewCard({
  overview,
  isLoading,
}: {
  overview?: PlatformSubscriptionOverviewDto;
  isLoading: boolean;
}) {
  const { canView } = useRolePermission("subscriptions");

  if (!canView) return null;

  return (
    <SectionCard title="Subscription overview" autoHeight>
      {isLoading ? (
        <p className="text-sm text-gray">Loading subscriptions…</p>
      ) : (
        <ul className="space-y-2.5">
          {rows.map((row) => (
            <li key={row.key}>
              <Link
                href={row.href}
                className="group flex items-center gap-3 rounded-md px-2 py-2 transition hover:bg-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
              >
                <span
                  aria-hidden="true"
                  className={`size-2.5 shrink-0 rounded-full ${row.dot}`}
                />
                <span className="min-w-0 flex-1 truncate text-sm font-semibold text-gray">
                  {row.label}
                </span>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-extrabold tabular-nums ${row.badge}`}
                >
                  {(overview?.[row.key] ?? 0).toLocaleString("en-US")}
                </span>
                <LuChevronRight
                  size={16}
                  aria-hidden="true"
                  className="shrink-0 text-gray transition group-hover:text-primary"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
