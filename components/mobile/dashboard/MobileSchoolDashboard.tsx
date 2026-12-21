"use client";

import { useState } from "react";
import QuickActions from "@/components/mobile/home/QuickActions";
import MobileSchoolActivities from "@/components/mobile/dashboard/MobileSchoolActivities";
import MobileSchoolAttendance from "@/components/mobile/dashboard/MobileSchoolAttendance";
import MobileSchoolClasses from "@/components/mobile/dashboard/MobileSchoolClasses";
import MobileSchoolStats from "@/components/mobile/dashboard/MobileSchoolStats";
import MobileSchoolTasks from "@/components/mobile/dashboard/MobileSchoolTasks";
import MobileSchoolTimetable from "@/components/mobile/dashboard/MobileSchoolTimetable";
import { useDashboardControllerOverview } from "@/app/api/endpoints";
import type { DashboardControllerOverviewRange } from "@/app/api/schemas";

const ranges: { value: DashboardControllerOverviewRange; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
  { value: "month", label: "This month" },
];

export default function MobileSchoolDashboard() {
  const [range, setRange] =
    useState<DashboardControllerOverviewRange>("week");
  const { data, isLoading, isError, refetch } = useDashboardControllerOverview(
    { range },
    { query: { refetchOnWindowFocus: false } },
  );

  const overview = data?.data;
  const rangeLabel =
    ranges.find((option) => option.value === range)?.label ?? "This week";

  return (
    <>
      <div
        role="tablist"
        aria-label="Attendance period"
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

      <MobileSchoolStats
        stats={overview?.stats}
        fees={overview?.fees}
        isLoading={isLoading}
      />
      <QuickActions />
      <MobileSchoolAttendance
        attendance={overview?.attendance}
        rangeLabel={rangeLabel}
        isLoading={isLoading}
      />
      <MobileSchoolTasks tasks={overview?.pendingTasks} isLoading={isLoading} />
      <MobileSchoolTimetable
        lessons={overview?.todayTimetable}
        isLoading={isLoading}
      />
      <MobileSchoolClasses
        data={overview?.classDistribution}
        isLoading={isLoading}
      />
      <MobileSchoolActivities
        activities={overview?.recentActivities}
        isLoading={isLoading}
      />
    </>
  );
}
