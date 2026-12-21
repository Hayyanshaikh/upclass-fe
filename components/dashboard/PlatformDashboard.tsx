"use client";

import { useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import SegmentedControl from "@/components/ui/SegmentedControl";
import PlatformExpiryAlertsCard from "@/components/dashboard/PlatformExpiryAlertsCard";
import PlatformGrowthCard from "@/components/dashboard/PlatformGrowthCard";
import PlatformQuickActionsCard from "@/components/dashboard/PlatformQuickActionsCard";
import PlatformRecentActivitiesCard from "@/components/dashboard/PlatformRecentActivitiesCard";
import PlatformRecentRequestsWidget from "@/components/dashboard/PlatformRecentRequestsWidget";
import PlatformStatGrid from "@/components/dashboard/PlatformStatGrid";
import PlatformSubscriptionOverviewCard from "@/components/dashboard/PlatformSubscriptionOverviewCard";
import { useDashboardControllerPlatform } from "@/app/api/endpoints";
import type { SegmentedOption } from "@/types/segmented-control";

type PlatformRange = "today" | "week" | "month" | "year";

const rangeOptions: SegmentedOption<PlatformRange>[] = [
  { label: "Today", value: "today" },
  { label: "This week", value: "week" },
  { label: "This month", value: "month" },
  { label: "This year", value: "year" },
];

export default function PlatformDashboard() {
  const [range, setRange] = useState<PlatformRange>("month");
  const { data, isLoading, isError, refetch } = useDashboardControllerPlatform(
    { range },
    { query: { refetchOnWindowFocus: false } },
  );

  const overview = data?.data;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Centralized overview of schools, plans and subscriptions."
        actions={
          <SegmentedControl
            label="Growth period"
            value={range}
            options={rangeOptions}
            onChange={setRange}
          />
        }
      />

      {isError && (
        <div
          role="alert"
          className="mb-4 flex flex-wrap items-center gap-3 rounded-md border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          <span>Unable to load platform dashboard data.</span>
          <button
            type="button"
            className="font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <PlatformStatGrid stats={overview?.stats} isLoading={isLoading} />

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PlatformGrowthCard points={overview?.growth} isLoading={isLoading} />
        </div>
        <PlatformSubscriptionOverviewCard
          overview={overview?.subscriptionOverview}
          isLoading={isLoading}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PlatformRecentRequestsWidget onChanged={() => void refetch()} />
        </div>
        <PlatformExpiryAlertsCard
          alerts={overview?.expiryAlerts}
          isLoading={isLoading}
        />
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="xl:col-span-2">
          <PlatformRecentActivitiesCard
            activities={overview?.recentActivities}
            isLoading={isLoading}
          />
        </div>
        <PlatformQuickActionsCard />
      </div>
    </div>
  );
}
