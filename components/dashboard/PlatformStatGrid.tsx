"use client";

import Link from "next/link";
import type { IconType } from "react-icons";
import {
  LuCircleCheck,
  LuCircleX,
  LuInbox,
  LuPackage,
  LuSchool,
  LuUsers,
} from "react-icons/lu";
import SectionCard from "@/components/ui/SectionCard";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { PlatformDashboardStatsDto } from "@/app/api/schemas";

type StatTile = {
  key: string;
  label: string;
  value: string;
  hint: string;
  href: string;
  icon: IconType;
  tone: string;
};

function formatCount(value: number | undefined) {
  return value === undefined ? "—" : value.toLocaleString("en-US");
}

export default function PlatformStatGrid({
  stats,
  isLoading,
}: {
  stats?: PlatformDashboardStatsDto;
  isLoading: boolean;
}) {
  const schools = useRolePermission("schools");
  const users = useRolePermission("users");
  const plans = useRolePermission("plans");
  const subscriptions = useRolePermission("subscriptions");

  const tiles: StatTile[] = [];

  if (schools.canView) {
    tiles.push(
      {
        key: "schools",
        label: "Total schools",
        value: formatCount(stats?.totalSchools),
        hint: "Registered on the platform",
        href: "/schools",
        icon: LuSchool,
        tone: "bg-primary/10 text-primary",
      },
      {
        key: "active-schools",
        label: "Active schools",
        value: formatCount(stats?.activeSchools),
        hint: "Currently enabled",
        href: "/schools",
        icon: LuCircleCheck,
        tone: "bg-success/10 text-success",
      },
    );
  }

  if (users.canView) {
    tiles.push({
      key: "users",
      label: "Total users",
      value: formatCount(stats?.totalUsers),
      hint: "Platform and school accounts",
      href: "/users",
      icon: LuUsers,
      tone: "bg-info/10 text-info",
    });
  }

  if (plans.canView) {
    tiles.push({
      key: "plans",
      label: "Total plans",
      value: formatCount(stats?.totalPlans),
      hint: "Subscription plans",
      href: "/plans",
      icon: LuPackage,
      tone: "bg-primary/10 text-primary",
    });
  }

  if (subscriptions.canView) {
    tiles.push(
      {
        key: "pending-requests",
        label: "Pending requests",
        value: formatCount(stats?.pendingRequests),
        hint: "Subscription requests awaiting review",
        href: "/subscription-requests",
        icon: LuInbox,
        tone: "bg-secondary/20 text-warning",
      },
      {
        key: "expired-subscriptions",
        label: "Expired subscriptions",
        value: formatCount(stats?.expiredSubscriptions),
        hint: "Past end date or marked expired",
        href: "/schools",
        icon: LuCircleX,
        tone: "bg-danger/10 text-danger",
      },
    );
  }

  if (tiles.length === 0) return null;

  return (
    <section
      className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
      aria-label="Platform statistics"
    >
      {tiles.map((tile) => {
        const Icon = tile.icon;

        return (
          <Link
            key={tile.key}
            href={tile.href}
            className="group block h-full rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <SectionCard className="h-full transition group-hover:border-primary/40 group-hover:shadow-sm">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-gray">
                    {tile.label}
                  </p>
                  <p className="mt-3 text-3xl leading-none font-extrabold tracking-tight tabular-nums text-dark">
                    {isLoading ? "…" : tile.value}
                  </p>
                  <p className="mt-2 truncate text-xs font-medium text-gray">
                    {tile.hint}
                  </p>
                </div>
                <span
                  aria-hidden="true"
                  className={`flex size-11 shrink-0 items-center justify-center rounded-md ${tile.tone}`}
                >
                  <Icon size={20} />
                </span>
              </div>
            </SectionCard>
          </Link>
        );
      })}
    </section>
  );
}
