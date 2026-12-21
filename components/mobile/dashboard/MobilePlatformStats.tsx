"use client";

import {
  LuCircleCheck,
  LuCircleX,
  LuInbox,
  LuPackage,
  LuSchool,
  LuUsers,
} from "react-icons/lu";
import MetricTile from "@/components/mobile/ui/MetricTile";
import { useRolePermission } from "@/hooks/useRolePermission";
import type { PlatformDashboardStatsDto } from "@/app/api/schemas";
import type { MobileMetric } from "@/types/mobile-dashboard";

function formatCount(value: number | undefined) {
  return value === undefined ? "—" : value.toLocaleString("en-US");
}

export default function MobilePlatformStats({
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

  const metrics: MobileMetric[] = [];

  if (schools.canView) {
    metrics.push(
      {
        label: "Total Schools",
        value: formatCount(stats?.totalSchools),
        icon: LuSchool,
        tone: "primary",
      },
      {
        label: "Active Schools",
        value: formatCount(stats?.activeSchools),
        icon: LuCircleCheck,
        tone: "success",
      },
    );
  }

  if (users.canView) {
    metrics.push({
      label: "Total Users",
      value: formatCount(stats?.totalUsers),
      icon: LuUsers,
      tone: "info",
    });
  }

  if (plans.canView) {
    metrics.push({
      label: "Total Plans",
      value: formatCount(stats?.totalPlans),
      icon: LuPackage,
      tone: "primary",
    });
  }

  if (subscriptions.canView) {
    metrics.push(
      {
        label: "Pending Requests",
        value: formatCount(stats?.pendingRequests),
        icon: LuInbox,
        tone: "warning",
      },
      {
        label: "Expired",
        value: formatCount(stats?.expiredSubscriptions),
        icon: LuCircleX,
        tone: "warning",
      },
    );
  }

  if (metrics.length === 0) return null;

  return (
    <section
      aria-label="Platform statistics"
      className="grid grid-cols-3 gap-2"
    >
      {metrics.map((metric) => (
        <MetricTile
          key={metric.label}
          {...metric}
          value={isLoading ? "…" : metric.value}
        />
      ))}
    </section>
  );
}
