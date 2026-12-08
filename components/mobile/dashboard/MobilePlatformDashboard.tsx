"use client";

import { useState } from "react";
import QuickActions from "@/components/mobile/home/QuickActions";
import MobilePlatformActivities from "@/components/mobile/dashboard/MobilePlatformActivities";
import MobilePlatformGrowth from "@/components/mobile/dashboard/MobilePlatformGrowth";
import MobilePlatformRecentRequests from "@/components/mobile/dashboard/MobilePlatformRecentRequests";
import MobilePlatformStats from "@/components/mobile/dashboard/MobilePlatformStats";
import MobilePlatformSubscriptions from "@/components/mobile/dashboard/MobilePlatformSubscriptions";
import { useDashboardControllerPlatform } from "@/app/api/endpoints";

type PlatformRange = "today" | "week" | "month" | "year";

const ranges: { value: PlatformRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
  { value: "year", label: "This year" },
];

const rangeLabels: Record<PlatformRange, string> = {
  today: "Today",
  week: "This week",
  month: "This month",
  year: "This year",
};

export default function MobilePlatformDashboard() {
  const [range, setRange] = useState<PlatformRange>("month");
  const { data, isLoading, isError, refetch } = useDashboardControllerPlatform(
    { range },
    { query: { refetchOnWindowFocus: false } },
  );

  const overview = data?.data;

  return (
    <>
      <div
        role="tablist"
        aria-label="Growth period"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {ranges.map((option) => {
          const active = option.value === range;

          return (
            <button
              key={option.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setRange(option.value)}
              className={`shrink-0 rounded-full border px-3 py-1.5 text-xs font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${
                active
                  ? "border-primary bg-primary text-background"
                  : "border-border bg-background text-gray"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>

      {isError && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-md border border-danger/30 bg-danger/5 px-3 py-2.5 text-xs text-danger"
        >
          <span>Unable to load dashboard data.</span>
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <MobilePlatformStats stats={overview?.stats} isLoading={isLoading} />
      <QuickActions />
      <MobilePlatformSubscriptions
        overview={overview?.subscriptionOverview}
        alerts={overview?.expiryAlerts}
        isLoading={isLoading}
      />
      <MobilePlatformGrowth
        points={overview?.growth}
        isLoading={isLoading}
        rangeLabel={rangeLabels[range]}
      />
      <MobilePlatformRecentRequests onChanged={() => void refetch()} />
      <MobilePlatformActivities
        activities={overview?.recentActivities}
        isLoading={isLoading}
      />
    </>
  );
}
