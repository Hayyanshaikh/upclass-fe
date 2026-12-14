"use client";

import { useState } from "react";
import PageHeader from "@/components/shared/PageHeader";
import SegmentedControl from "@/components/ui/SegmentedControl";
import AttendanceOverviewCard from "@/components/dashboard/AttendanceOverviewCard";
import ClassDistributionCard from "@/components/dashboard/ClassDistributionCard";
import DashboardStatGrid from "@/components/dashboard/DashboardStatGrid";
import PendingTasksCard from "@/components/dashboard/PendingTasksCard";
import QuickActionsCard from "@/components/dashboard/QuickActionsCard";
import RecentActivitiesCard from "@/components/dashboard/RecentActivitiesCard";
import TodayTimetableCard from "@/components/dashboard/TodayTimetableCard";
import { useDashboardControllerOverview } from "@/app/api/endpoints";
import type { SegmentedOption } from "@/types/segmented-control";

type DashboardRange = "today" | "week" | "month";

const rangeOptions: SegmentedOption<DashboardRange>[] = [
  { label: "Today", value: "today" },
  { label: "This week", value: "week" },
  { label: "This month", value: "month" },
];

export default function SchoolDashboard() {
  const [range, setRange] = useState<DashboardRange>("week");
  const { data, isLoading, isError, refetch } = useDashboardControllerOverview(
    { range },
    { query: { refetchOnWindowFocus: false } },
  );

  const overview = data?.data;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="A live snapshot of your school."
        actions={
          <SegmentedControl
            label="Attendance period"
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
          <span>Unable to load dashboard data.</span>
          <button
            type="button"
            className="font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-danger"
            onClick={() => void refetch()}
          >
            Retry
          </button>
        </div>
      )}

      <DashboardStatGrid
        stats={overview?.stats}
        fees={overview?.fees}
        isLoading={isLoading}
      />

      <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="flex flex-col gap-4 xl:col-span-2">
          <AttendanceOverviewCard
            attendance={overview?.attendance}
            isLoading={isLoading}
          />
          <TodayTimetableCard
            lessons={overview?.todayTimetable}
            isLoading={isLoading}
          />
          <RecentActivitiesCard
            activities={overview?.recentActivities}
            isLoading={isLoading}
          />
        </div>

        <div className="flex flex-col gap-4">
          <PendingTasksCard
            tasks={overview?.pendingTasks}
            isLoading={isLoading}
          />
          <ClassDistributionCard
            data={overview?.classDistribution}
            isLoading={isLoading}
          />
          <QuickActionsCard />
        </div>
      </div>
    </div>
  );
}
