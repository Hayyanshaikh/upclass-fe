"use client";

import HomeStats from "@/components/mobile/home/HomeStats";
import QuickActions from "@/components/mobile/home/QuickActions";
import AttendanceOverview from "@/components/mobile/home/AttendanceOverview";
import PendingLeaveRequests from "@/components/mobile/home/PendingLeaveRequests";
import UpcomingTimetable from "@/components/mobile/home/UpcomingTimetable";
import MobilePlatformDashboard from "@/components/mobile/dashboard/MobilePlatformDashboard";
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
      {isPlatformUser ? (
        <MobilePlatformDashboard />
      ) : (
        <>
          <HomeStats />
          <QuickActions />
          <AttendanceOverview />
          <PendingLeaveRequests />
          <UpcomingTimetable />
        </>
      )}
    </div>
  );
}
