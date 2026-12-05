"use client";

import HomeStats from "@/components/mobile/home/HomeStats";
import PlatformPlanUsage from "@/components/mobile/home/PlatformPlanUsage";
import PlatformRecentRequests from "@/components/mobile/home/PlatformRecentRequests";
import PlatformSchoolsOverview from "@/components/mobile/home/PlatformSchoolsOverview";
import QuickActions from "@/components/mobile/home/QuickActions";
import AttendanceOverview from "@/components/mobile/home/AttendanceOverview";
import PendingLeaveRequests from "@/components/mobile/home/PendingLeaveRequests";
import RecentActivity from "@/components/mobile/home/RecentActivity";
import UpcomingTimetable from "@/components/mobile/home/UpcomingTimetable";
import { useStorageStore } from "@/stores/storage";
import type { LoginResponseUserDto } from "@/app/api/schemas";

export default function MobileHome() {
  const user = useStorageStore((state) => state.values.user) as
    | LoginResponseUserDto
    | undefined;

  const isPlatformUser = !user?.school?.id;

  return (
    <div className="flex flex-col gap-4">
      <h1 className="sr-only">Dashboard</h1>
      <HomeStats />
      <QuickActions />
      {isPlatformUser ? (
        <>
          <PlatformSchoolsOverview />
          <PlatformPlanUsage />
          <PlatformRecentRequests />
        </>
      ) : (
        <>
          <AttendanceOverview />
          {/* <RecentActivity /> — preview data; replaced by API-driven PendingLeaveRequests */}
          <PendingLeaveRequests />
          <UpcomingTimetable />
        </>
      )}
    </div>
  );
}
